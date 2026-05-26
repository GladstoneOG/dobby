package com.carolus.ticketing.service;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Service
public class FileStorageService {

    private final Path rootLocation = Paths.get("uploads");

    public FileStorageService() {
        try {
            Files.createDirectories(rootLocation);
        } catch (IOException e) {
            throw new RuntimeException("Could not initialize storage folder!", e);
        }
    }

    public String storeFile(MultipartFile file) {
        if (file.isEmpty()) {
            throw new RuntimeException("Failed to store empty file.");
        }

        if (file.getSize() > 10 * 1024 * 1024) {
            throw new RuntimeException("File size exceeds maximum limit of 10MB.");
        }

        // Validate Magic Bytes to prevent malicious renamed executables
        try (InputStream is = file.getInputStream()) {
            byte[] header = new byte[8];
            int bytesRead = is.read(header);
            if (bytesRead > 0 && isExecutable(header)) {
                throw new RuntimeException("Invalid file type! Executable files are not allowed.");
            }
        } catch (IOException e) {
            throw new RuntimeException("Error reading file stream for verification", e);
        }

        String originalFilename = file.getOriginalFilename();
        String extension = "";
        if (originalFilename != null && originalFilename.contains(".")) {
            extension = originalFilename.substring(originalFilename.lastIndexOf("."));
        }

        String newFilename = UUID.randomUUID().toString() + extension;

        try {
            Path destinationFile = this.rootLocation.resolve(Paths.get(newFilename)).normalize().toAbsolutePath();
            if (!destinationFile.getParent().equals(this.rootLocation.toAbsolutePath())) {
                // This is a security check to prevent directory traversal
                throw new RuntimeException("Cannot store file outside current directory.");
            }
            try (InputStream inputStream = file.getInputStream()) {
                Files.copy(inputStream, destinationFile, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException e) {
            throw new RuntimeException("Failed to store file.", e);
        }

        return "/api/files/download/" + newFilename;
    }

    private boolean isExecutable(byte[] header) {
        if (header.length < 2) return false;
        // Check for PE/MZ executable format ('M' 'Z')
        if (header[0] == 0x4D && header[1] == 0x5A) {
            return true;
        }
        // ELF format
        if (header.length >= 4 && header[0] == 0x7F && header[1] == 0x45 && header[2] == 0x4C && header[3] == 0x46) {
            return true;
        }
        // Script header starting with #!
        if (header[0] == 0x23 && header[1] == 0x21) {
            return true;
        }
        return false;
    }

    public Path load(String filename) {
        return rootLocation.resolve(filename);
    }
}
