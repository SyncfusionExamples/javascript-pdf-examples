# How to Secure a PDF Document Using the JavaScript PDF Library

This sample demonstrates how to secure a PDF document using the **Syncfusion JavaScript PDF Library**. It shows how to encrypt a PDF document, restrict user permissions, and decrypt a protected PDF document programmatically.

## Features Demonstrated

This sample shows how to:

- Load an existing PDF document from a local file.
- Encrypt a PDF document using AES 256-bit encryption.
- Set user and owner passwords for PDF protection.
- Restrict PDF permissions such as printing and content copying.
- Remove password protection from a PDF document.
- Save and download the processed PDF document.
- Release resources after processing the PDF document.

## Project Structure

### app.ts

#### encryptPDF()

The `encryptPDF()` method performs the following operations:

- Loads the input PDF document.
- Configures AES 256-bit encryption.
- Sets user and owner passwords for document protection.
- Applies the encryption settings.
- Saves the encrypted PDF document.
- Releases resources after processing.

#### restrictPDFPermissions()

The `restrictPDFPermissions()` method performs the following operations:

- Loads the encrypted PDF document using the owner password.
- Configures PDF permissions to allow printing and content copying.
- Applies the updated permission settings.
- Saves the modified PDF document.
- Releases resources after processing.

#### decryptPDF()

The `decryptPDF()` method performs the following operations:

- Loads the password-protected PDF document using the owner password.
- Removes the user and owner passwords.
- Restores the default permissions.
- Saves the decrypted PDF document.
- Releases resources after processing.

#### getInputBytes()

The `getInputBytes()` helper method performs the following operations:

- Loads the PDF document from the specified location.
- Converts the document into a `Uint8Array`.
- Returns the PDF data for further processing.

### app.html

The user interface includes:

- **Encrypt PDF** button
- **Restrict PDF Permissions** button
- **Decrypt PDF** button

When a button is clicked, the application performs the selected security operation and downloads the resulting PDF document.

## Prerequisites

Ensure the following software is installed:

- Node.js
- Angular CLI

## Installation

```bash
npm install @syncfusion/ej2-pdf
```

## Running the Application

Install the project dependencies:

```bash
npm install
```

Start the Angular development server:

```bash
ng serve
```

Open the application in your browser:

```text
http://localhost:4200/
```

## Additional Resources

### Documentation

[JavaScript PDF Library Documentation](https://help.syncfusion.com/document-processing/pdf/pdf-library/javascript/encryption)

### Online Demos

[JavaScript PDF Library Demos](https://document.syncfusion.com/demos/document-library/angular/#/tailwind3/pdf/encryption)

### Product Page

[JavaScript PDF Library Product Page](https://www.syncfusion.com/document-sdk/javascript-pdf-library)
