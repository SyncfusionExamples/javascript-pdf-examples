import { Component } from '@angular/core';
import {
  PdfDocument, PdfEncryptionType,
  PdfPermissionFlag, PdfSecurityOptions
} from '@syncfusion/ej2-pdf';

@Component({
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  
  // URL of the input PDF document
  private readonly documentUrl = 'assets/Input.pdf';

  // Variable to store PDF document bytes 
  private documentBytes!: Uint8Array;

  // Load the PDF document when the component initializes
  async ngOnInit(): Promise<void> {
    this.documentBytes = await this.getInputBytes(this.documentUrl);
  }

  async encryptPDF(): Promise<void> {

    // Load the PDF document from the byte array
    let pdfDocument: PdfDocument = new PdfDocument(this.documentBytes);
    
    // Configure AES 256-bit encryption with user and owner passwords
    const securityOptions: PdfSecurityOptions = {
      encryptionType: PdfEncryptionType.aesBit256Rev5,
      ownerPassword: 'ownerPassword256',
      userPassword: 'userPassword256',
    };

    // Apply encryption settings to the document
    pdfDocument.setSecurity(securityOptions);

     // Save the encrypted PDF document
    pdfDocument.save('ProtectedDocument.pdf');

    // Release PDF resources
    pdfDocument.destroy();
  }

  async restrictPDFPermissions(): Promise<void> {

    // Load the encrypted PDF document using the owner password
    let pdfDocument: PdfDocument = new PdfDocument(this.documentBytes, 'ownerPassword256');
    
    // Define permissions to allow printing and content copying
    const securityOptions: PdfSecurityOptions = {
      permissions: PdfPermissionFlag.print | PdfPermissionFlag.copyContent
    };

    // Apply the updated security permissions to the PDF
    pdfDocument.setSecurity(securityOptions);

    // Save the PDF with the updated permissions
    pdfDocument.save('UpdatedPermissions.pdf');

    // Release PDF resources
    pdfDocument.destroy();
  }

  async decryptPDF(): Promise<void> {

    // Load the password-protected PDF document using the owner password
    let pdfdocument: PdfDocument = new PdfDocument(this.documentBytes, 'ownerPassword256');
    
    // Remove passwords and restore default permissions
    const securityOptions: PdfSecurityOptions = {
       userPassword: '',
       ownerPassword: '',
       permissions: PdfPermissionFlag.default,
    };

    // Apply the decryption settings
    pdfdocument.setSecurity(securityOptions);

    // Save the decrypted PDF document
    pdfdocument.save('DecryptedDocument.pdf');

    // Release PDF resources
    pdfdocument.destroy();
  }

  // Fetch the PDF document and return its bytes
  private async getInputBytes(url: string): Promise<Uint8Array> {

    // Send a request to retrieve the PDF
    const response = await fetch(url);

    // Convert the response into a byte array
    return new Uint8Array(await response.arrayBuffer());
  }
}
