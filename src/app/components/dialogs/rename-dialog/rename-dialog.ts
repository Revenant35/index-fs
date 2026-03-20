import { Component, inject, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface RenameDialogData {
  currentName: string;
}

@Component({
  selector: 'app-rename-dialog',
  imports: [MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, FormField],
  templateUrl: './rename-dialog.html',
  styleUrl: './rename-dialog.scss',
})
export class RenameDialog {
  private dialogRef = inject(MatDialogRef<RenameDialog>);
  public data = inject<RenameDialogData>(MAT_DIALOG_DATA);

  private readonly model = signal({ name: this.data.currentName });
  protected readonly form = form(this.model, (p) => {
    required(p.name);
  });

  protected submit(): void {
    if (!this.form().valid()) {
      return;
    }

    const name = this.model().name.trim();
    if (!name) return;
    this.dialogRef.close(name);
  }
}
