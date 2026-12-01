package com.example.lead_backend;

import com.example.lead_backend.config.AppProperties;
import com.example.lead_backend.service.SpreadsheetExtractionService;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class SpreadsheetExtractionServiceTest {

    @TempDir
    Path tempDir;

    @Test
    void extractsLeadsFromCsv() {
        AppProperties props = new AppProperties();
        props.getUpload().setDir(tempDir.toString());
        SpreadsheetExtractionService svc = new SpreadsheetExtractionService(props);

        String csv = "Contact Name,Company,Email,Mobile,Stage,Deal Value,Assigned To\n"
                + "Rahul Verma,Verma Tech,rahul@vermatech.in,+91 98111 22334,Quotation Sent,250000,Priya Nair\n";
        MockMultipartFile file = new MockMultipartFile("file", "leads.csv", "text/csv", csv.getBytes(StandardCharsets.UTF_8));

        String stored = svc.storeUploadedFile(file);
        List<Map<String, Object>> rows = svc.extractLeads("/api/apps/abc/files/" + stored);

        assertEquals(1, rows.size());
        assertEquals("Rahul Verma", rows.get(0).get("name"));
        assertEquals("Verma Tech", rows.get(0).get("company"));
        assertEquals(250000.0, (Double) rows.get(0).get("value"), 0.01);
        assertEquals("Priya Nair", rows.get(0).get("assigned_to"));
    }

    @Test
    void extractsLeadsFromXlsx() throws Exception {
        AppProperties props = new AppProperties();
        props.getUpload().setDir(tempDir.toString());
        SpreadsheetExtractionService svc = new SpreadsheetExtractionService(props);

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (XSSFWorkbook wb = new XSSFWorkbook()) {
            Sheet sheet = wb.createSheet("Leads");
            Row header = sheet.createRow(0);
            header.createCell(0).setCellValue("Name");
            header.createCell(1).setCellValue("Phone");
            header.createCell(2).setCellValue("Value");
            Row r1 = sheet.createRow(1);
            r1.createCell(0).setCellValue("Sneha Iyer");
            r1.createCell(1).setCellValue("9876500011");
            r1.createCell(2).setCellValue(125000);
            wb.write(baos);
        }

        MockMultipartFile file = new MockMultipartFile(
                "file", "leads.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                baos.toByteArray()
        );
        String stored = svc.storeUploadedFile(file);
        List<Map<String, Object>> rows = svc.extractLeads(stored);

        assertEquals(1, rows.size());
        assertEquals("Sneha Iyer", rows.get(0).get("name"));
        assertEquals("9876500011", rows.get(0).get("phone"));
        assertEquals(125000.0, (Double) rows.get(0).get("value"), 0.01);
    }
}
