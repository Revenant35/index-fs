import { Component, inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { FileExplorer } from './components/file-explorer/file-explorer';
import { FileSystemService } from './services/file-system.service';
import { AboutDialog } from './components/dialogs/about-dialog/about-dialog';

@Component({
  selector: 'app-root',
  imports: [MatButtonModule, MatToolbarModule, MatIconModule, FileExplorer],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  private fs = inject(FileSystemService);
  private dialog = inject(MatDialog);

  openAbout(): void {
    this.dialog.open(AboutDialog, { width: '320px' });
  }

  async ngOnInit(): Promise<void> {
    await this.fs.initialize();
    await this.seedDemoData();
  }

  private async seedDemoData(): Promise<void> {
    const existing = await this.fs.listDirectory('/');
    if (existing.length > 0) return;

    await this.fs.createFolder('/', 'Documents');
    await this.fs.createFolder('/', 'Pictures');
    await this.fs.createFile('/', 'readme.txt', 'Welcome to IndexDB Filesystem!');
    await this.fs.createFolder('/Documents/', 'Reports');
    await this.fs.createFile('/Documents/', 'notes.txt', 'Some notes here...');
    await this.fs.createFile('/Documents/Reports/', 'q1-report.txt', 'Q1 revenue: $1M');
  }
}
