import { Injectable, inject } from '@angular/core';
import { IndexedDbService } from './indexed-db.service';
import { FileSystemEntry } from '../models/filesystem.models';

@Injectable({ providedIn: 'root' })
export class FileSystemService {
  private db = inject(IndexedDbService);

  async initialize(): Promise<void> {
    const root = await this.db.getByPath('/');
    if (!root) {
      const now = new Date();
      await this.db.put({
        path: '/',
        name: 'Root',
        type: 'folder',
        size: 0,
        createdAt: now,
        modifiedAt: now,
      });
    }
  }

  async listDirectory(path: string): Promise<FileSystemEntry[]> {
    const allDescendants = await this.db.getByPathPrefix(path);
    const depth = path === '/' ? 1 : path.split('/').filter(Boolean).length + 1;

    return allDescendants.filter(entry => {
      if (entry.path === path) return false;
      const entryParts = entry.path.replace(/\/$/, '').split('/').filter(Boolean);
      return entryParts.length === depth;
    });
  }

  async createFolder(parentPath: string, name: string): Promise<FileSystemEntry> {
    const folderPath = parentPath + name + '/';
    const now = new Date();
    return this.db.put({
      path: folderPath,
      name,
      type: 'folder',
      size: 0,
      createdAt: now,
      modifiedAt: now,
    });
  }

  async createFile(parentPath: string, name: string, content: string = ''): Promise<FileSystemEntry> {
    const filePath = parentPath + name;
    const now = new Date();
    return this.db.put({
      path: filePath,
      name,
      type: 'file',
      content,
      size: new Blob([content]).size,
      createdAt: now,
      modifiedAt: now,
    });
  }

  async deleteEntry(entry: FileSystemEntry): Promise<void> {
    if (entry.type === 'folder') {
      await this.db.deleteByPathPrefix(entry.path);
    } else if (entry.id != null) {
      await this.db.deleteById(entry.id);
    }
  }

  async renameEntry(entry: FileSystemEntry, newName: string): Promise<void> {
    const parentPath = this.getParentPath(entry.path);

    if (entry.type === 'folder') {
      const oldPath = entry.path;
      const newPath = parentPath + newName + '/';
      const descendants = await this.db.getByPathPrefix(oldPath);

      for (const desc of descendants) {
        desc.path = desc.path.replace(oldPath, newPath);
        if (desc.id === entry.id) {
          desc.name = newName;
        }
        desc.modifiedAt = new Date();
        await this.db.put(desc);
      }
    } else {
      const newPath = parentPath + newName;
      entry.path = newPath;
      entry.name = newName;
      entry.modifiedAt = new Date();
      await this.db.put(entry);
    }
  }

  async updateFileContent(entry: FileSystemEntry, content: string): Promise<void> {
    entry.content = content;
    entry.size = new Blob([content]).size;
    entry.modifiedAt = new Date();
    await this.db.put(entry);
  }

  async search(query: string): Promise<FileSystemEntry[]> {
    const all = await this.db.getAll();
    const lower = query.toLowerCase();
    return all.filter(e => e.path !== '/' && e.name.toLowerCase().includes(lower));
  }

  getParentPath(path: string): string {
    const cleaned = path.endsWith('/') ? path.slice(0, -1) : path;
    const lastSlash = cleaned.lastIndexOf('/');
    return cleaned.substring(0, lastSlash + 1);
  }
}
