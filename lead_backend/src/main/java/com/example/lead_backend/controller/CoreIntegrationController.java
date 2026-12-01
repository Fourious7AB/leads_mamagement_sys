package com.example.lead_backend.controller;

import com.example.lead_backend.service.SpreadsheetExtractionService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Path;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/apps/{appId}")
@RequiredArgsConstructor
public class CoreIntegrationController {

    private final SpreadsheetExtractionService extractionService;

    @PostMapping(
            value = "/integration-endpoints/Core/UploadFile",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public Map<String, String> uploadFile(
            @PathVariable String appId,
            @RequestParam("file") MultipartFile file
    ) {
        String storedId = extractionService.storeUploadedFile(file);
        return Map.of("file_url", "/api/apps/" + appId + "/files/" + storedId);
    }

    @PostMapping("/integration-endpoints/Core/ExtractDataFromUploadedFile")
    public Map<String, Object> extractData(@RequestBody Map<String, Object> body) {
        String fileUrl = body.get("file_url") != null ? String.valueOf(body.get("file_url")) : "";
        List<Map<String, Object>> leads = extractionService.extractLeads(fileUrl);
        return Map.of(
                "status", "success",
                "output", Map.of("leads", leads)
        );
    }

    @GetMapping("/files/{fileId}")
    public ResponseEntity<Resource> downloadFile(@PathVariable String fileId) {
        Path path = extractionService.resolveStoredFile(fileId);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + path.getFileName() + "\"")
                .body(new FileSystemResource(path));
    }
}
