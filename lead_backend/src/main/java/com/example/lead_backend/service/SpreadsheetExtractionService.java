package com.example.lead_backend.service;

import com.example.lead_backend.config.AppProperties;
import com.example.lead_backend.exception.ApiException;
import lombok.RequiredArgsConstructor;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.apache.poi.ss.usermodel.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStreamReader;
import java.io.Reader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;

@Service
@RequiredArgsConstructor
public class SpreadsheetExtractionService {

    private static final Map<String, String> HEADER_TO_FIELD = Map.ofEntries(
            Map.entry("name", "name"),
            Map.entry("contact", "name"),
            Map.entry("contactname", "name"),
            Map.entry("customer", "name"),
            Map.entry("customername", "name"),
            Map.entry("leadname", "name"),
            Map.entry("fullname", "name"),
            Map.entry("company", "company"),
            Map.entry("organisation", "company"),
            Map.entry("organization", "company"),
            Map.entry("companyname", "company"),
            Map.entry("email", "email"),
            Map.entry("emailaddress", "email"),
            Map.entry("phone", "phone"),
            Map.entry("mobile", "phone"),
            Map.entry("mobileno", "phone"),
            Map.entry("phonenumber", "phone"),
            Map.entry("contactnumber", "phone"),
            Map.entry("stage", "stage"),
            Map.entry("pipelinestage", "stage"),
            Map.entry("status", "stage"),
            Map.entry("value", "value"),
            Map.entry("dealvalue", "value"),
            Map.entry("amount", "value"),
            Map.entry("assignedto", "assigned_to"),
            Map.entry("assignedrep", "assigned_to"),
            Map.entry("assigned", "assigned_to"),
            Map.entry("rep", "assigned_to"),
            Map.entry("salesperson", "assigned_to"),
            Map.entry("owner", "assigned_to"),
            Map.entry("source", "source"),
            Map.entry("leadsource", "source"),
            Map.entry("priority", "priority"),
            Map.entry("grade", "lead_grade"),
            Map.entry("leadgrade", "lead_grade"),
            Map.entry("temperature", "lead_grade"),
            Map.entry("nextfollowup", "next_follow_up"),
            Map.entry("followup", "next_follow_up"),
            Map.entry("followupdate", "next_follow_up"),
            Map.entry("remarks", "remarks"),
            Map.entry("comments", "remarks"),
            Map.entry("notes", "notes"),
            Map.entry("description", "notes")
    );

    private final AppProperties appProperties;

    public String storeUploadedFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "EMPTY_FILE", "Please choose a spreadsheet file to upload");
        }
        String original = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase(Locale.ROOT) : "";
        String ext;
        if (original.endsWith(".xlsx")) ext = ".xlsx";
        else if (original.endsWith(".xls")) ext = ".xls";
        else if (original.endsWith(".csv")) ext = ".csv";
        else {
            throw new ApiException(HttpStatus.BAD_REQUEST, "UNSUPPORTED_FILE", "Supported formats are .xlsx, .xls, and .csv");
        }

        try {
            Path dir = Paths.get(appProperties.getUpload().getDir()).toAbsolutePath().normalize();
            Files.createDirectories(dir);
            String storedFilename = UUID.randomUUID() + ext;
            Path target = dir.resolve(storedFilename).normalize();
            if (!target.startsWith(dir)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_FILE_PATH", "Invalid upload path");
            }
            file.transferTo(target);
            return storedFilename;
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "UPLOAD_FAILED", "Could not store uploaded file");
        }
    }

    public Path resolveStoredFile(String fileUrlOrId) {
        if (fileUrlOrId == null || fileUrlOrId.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "MISSING_FILE_URL", "file_url is required");
        }
        String name = fileUrlOrId.trim();
        int slash = name.lastIndexOf('/');
        if (slash >= 0) {
            name = name.substring(slash + 1);
        }
        if (!name.matches("^[a-zA-Z0-9-]+\\.(xlsx|xls|csv)$")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_FILE_URL", "Invalid file reference");
        }
        Path dir = Paths.get(appProperties.getUpload().getDir()).toAbsolutePath().normalize();
        Path filePath = dir.resolve(name).normalize();
        if (!filePath.startsWith(dir) || !Files.exists(filePath)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "FILE_NOT_FOUND", "Uploaded file not found");
        }
        return filePath;
    }

    public List<Map<String, Object>> extractLeads(String fileUrl) {
        Path path = resolveStoredFile(fileUrl);
        String filename = path.getFileName().toString().toLowerCase(Locale.ROOT);
        try {
            if (filename.endsWith(".csv")) {
                return parseCsv(path);
            }
            return parseExcel(path);
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "PARSE_ERROR", "Could not read spreadsheet: " + ex.getMessage());
        }
    }

    private List<Map<String, Object>> parseCsv(Path path) throws IOException {
        try (Reader reader = new InputStreamReader(Files.newInputStream(path), StandardCharsets.UTF_8);
             CSVParser parser = CSVFormat.DEFAULT.builder().setHeader().setSkipHeaderRecord(true).setTrim(true).build().parse(reader)) {

            Map<String, String> headerMapping = new LinkedHashMap<>();
            for (String h : parser.getHeaderNames()) {
                String mapped = mapHeader(h);
                if (mapped != null) {
                    headerMapping.put(h, mapped);
                }
            }

            List<Map<String, Object>> rows = new ArrayList<>();
            for (CSVRecord record : parser) {
                Map<String, Object> row = new LinkedHashMap<>();
                for (Map.Entry<String, String> entry : headerMapping.entrySet()) {
                    String val = record.get(entry.getKey());
                    if (val != null && !val.isBlank()) {
                        row.put(entry.getValue(), parseCellField(entry.getValue(), val.trim()));
                    }
                }
                if (!row.isEmpty()) {
                    rows.add(row);
                }
            }
            return rows;
        }
    }

    private List<Map<String, Object>> parseExcel(Path path) throws IOException {
        DataFormatter formatter = new DataFormatter();
        try (Workbook workbook = WorkbookFactory.create(Files.newInputStream(path))) {
            Sheet sheet = workbook.getNumberOfSheets() > 0 ? workbook.getSheetAt(0) : null;
            if (sheet == null) {
                return List.of();
            }
            Iterator<Row> rowIter = sheet.rowIterator();
            if (!rowIter.hasNext()) {
                return List.of();
            }

            Row headerRow = rowIter.next();
            Map<Integer, String> colMapping = new LinkedHashMap<>();
            for (Cell cell : headerRow) {
                String rawHeader = formatter.formatCellValue(cell);
                String mapped = mapHeader(rawHeader);
                if (mapped != null) {
                    colMapping.put(cell.getColumnIndex(), mapped);
                }
            }

            List<Map<String, Object>> rows = new ArrayList<>();
            while (rowIter.hasNext()) {
                Row row = rowIter.next();
                Map<String, Object> lead = new LinkedHashMap<>();
                for (Map.Entry<Integer, String> entry : colMapping.entrySet()) {
                    Cell cell = row.getCell(entry.getKey());
                    if (cell == null) continue;
                    String field = entry.getValue();
                    if ("value".equals(field) && cell.getCellType() == CellType.NUMERIC) {
                        lead.put(field, cell.getNumericCellValue());
                    } else if ("next_follow_up".equals(field)
                            && cell.getCellType() == CellType.NUMERIC
                            && DateUtil.isCellDateFormatted(cell)) {
                        lead.put(field, cell.getLocalDateTimeCellValue().toString());
                    } else {
                        String val = formatter.formatCellValue(cell).trim();
                        if (!val.isEmpty()) {
                            lead.put(field, parseCellField(field, val));
                        }
                    }
                }
                if (!lead.isEmpty()) {
                    rows.add(lead);
                }
            }
            return rows;
        }
    }

    private static String mapHeader(String rawHeader) {
        if (rawHeader == null) return null;
        String clean = rawHeader.replace("\ufeff", "").trim().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
        return HEADER_TO_FIELD.get(clean);
    }

    private static Object parseCellField(String field, String raw) {
        if ("value".equals(field)) {
            String numeric = raw.replaceAll("[^0-9.-]", "");
            if (numeric.isEmpty()) return 0;
            try {
                return Double.parseDouble(numeric);
            } catch (NumberFormatException e) {
                return 0;
            }
        }
        return raw;
    }
}
