import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface CreateDialogData {
  type: 'file' | 'folder';
}

export interface CreateDialogResult {
  name: string;
  content?: string;
}

@Component({
  selector: 'app-create-dialog',
  imports: [FormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  templateUrl: './create-dialog.html',
  styleUrl: './create-dialog.scss',
})
export class CreateDialog {
  private dialogRef = inject(MatDialogRef<CreateDialog>);
  data: CreateDialogData = inject(MAT_DIALOG_DATA);

  name = '';
  content = '';

  submit(): void {
    if (!this.name.trim()) return;
    const result: CreateDialogResult = { name: this.name.trim() };
    if (this.data.type === 'file') {
      result.content = this.content;
    }
    this.dialogRef.close(result);
  }
}
