import { Component, inject, OnInit } from '@angular/core';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { FileExplorer } from './components/file-explorer/file-explorer';
import { FileSystemService } from './services/file-system.service';

@Component({
  selector: 'app-root',
  imports: [MatToolbarModule, MatIconModule, FileExplorer],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  private fs = inject(FileSystemService);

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
