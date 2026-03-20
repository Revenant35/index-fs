import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface RenameDialogData {
  currentName: string;
}

@Component({
  selector: 'app-rename-dialog',
  imports: [FormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  templateUrl: './rename-dialog.html',
  styleUrl: './rename-dialog.scss',
})
export class RenameDialog {
  private dialogRef = inject(MatDialogRef<RenameDialog>);
  data: RenameDialogData = inject(MAT_DIALOG_DATA);

  newName = this.data.currentName;

  submit(): void {
    if (!this.newName.trim()) return;
    this.dialogRef.close(this.newName.trim());
  }
}
