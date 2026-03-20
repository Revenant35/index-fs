import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface FileContentDialogData {
  name: string;
  content: string;
}

@Component({
  selector: 'app-file-content-dialog',
  imports: [FormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  templateUrl: './file-content-dialog.html',
  styleUrl: './file-content-dialog.scss',
})
export class FileContentDialog {
  private dialogRef = inject(MatDialogRef<FileContentDialog>);
  data: FileContentDialogData = inject(MAT_DIALOG_DATA);

  content = this.data.content ?? '';

  save(): void {
    this.dialogRef.close(this.content);
  }
}
