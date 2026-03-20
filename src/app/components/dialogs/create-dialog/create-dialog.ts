import { Component, inject, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface CreateDialogData {
  type: 'file' | 'folder';
}

export interface CreateDialogResult {
  name: string;
}

@Component({
  selector: 'app-create-dialog',
  imports: [MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, FormField],
  templateUrl: './create-dialog.html',
  styleUrl: './create-dialog.scss',
})
export class CreateDialog {
  private dialogRef = inject(MatDialogRef<CreateDialog>);
  public data = inject<CreateDialogData>(MAT_DIALOG_DATA);

  private readonly model = signal({ name: '' });
  protected readonly form = form(this.model, (p) => {
    required(p.name);
  });

  protected submit(): void {
    if (!this.form().valid()) {
      return;
    }

    const name = this.model().name.trim();
    if (!name) return;
    this.dialogRef.close({ name } satisfies CreateDialogResult);
  }
}
