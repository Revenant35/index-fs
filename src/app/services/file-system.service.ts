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
    const result = await this.listDirectoryWithMeta(path);
    return result.entries;
  }

  async listDirectoryWithMeta(path: string): Promise<{ entries: FileSystemEntry[]; emptyFolders: Set<string> }> {
    const allDescendants = await this.db.getByPathPrefix(path);
    const depth = path === '/' ? 1 : path.split('/').filter(Boolean).length + 1;

    const entries = allDescendants.filter(entry => {
      if (entry.path === path) return false;
      const entryParts = entry.path.replace(/\/$/, '').split('/').filter(Boolean);
      return entryParts.length === depth;
    });

    const folderPaths = new Set(
      entries.filter(e => e.type === 'folder').map(e => e.path)
    );

    const emptyFolders = new Set<string>(folderPaths);
    for (const desc of allDescendants) {
      if (desc.path === path) continue;
      for (const fp of emptyFolders) {
        if (desc.path !== fp && desc.path.startsWith(fp)) {
          emptyFolders.delete(fp);
        }
      }
      if (emptyFolders.size === 0) break;
    }

    return { entries, emptyFolders };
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

  async moveEntry(entry: FileSystemEntry, destPath: string): Promise<void> {
    if (entry.type === 'folder' && destPath.startsWith(entry.path)) {
      throw new Error('Cannot move a folder into itself');
    }

    const newName = entry.name;

    if (entry.type === 'folder') {
      const oldPath = entry.path;
      const newPath = destPath + newName + '/';
      const existing = await this.db.getByPath(newPath);
      if (existing) throw new Error(`"${newName}" already exists in the destination`);

      const descendants = await this.db.getByPathPrefix(oldPath);
      for (const desc of descendants) {
        desc.path = desc.path.replace(oldPath, newPath);
        if (desc.id === entry.id) desc.name = newName;
        desc.modifiedAt = new Date();
        await this.db.put(desc);
      }
    } else {
      const newPath = destPath + newName;
      const existing = await this.db.getByPath(newPath);
      if (existing) throw new Error(`"${newName}" already exists in the destination`);

      entry.path = newPath;
      entry.modifiedAt = new Date();
      await this.db.put(entry);
    }
  }

  async copyEntry(entry: FileSystemEntry, destPath: string): Promise<void> {
    if (entry.type === 'folder' && destPath.startsWith(entry.path)) {
      throw new Error('Cannot copy a folder into itself');
    }

    const now = new Date();

    if (entry.type === 'folder') {
      const oldPath = entry.path;
      let newName = entry.name;
      while (await this.db.getByPath(destPath + newName + '/')) {
        newName += ' (copy)';
      }
      const newPath = destPath + newName + '/';

      const descendants = await this.db.getByPathPrefix(oldPath);
      for (const desc of descendants) {
        const copy: FileSystemEntry = {
          path: desc.path.replace(oldPath, newPath),
          name: desc.id === entry.id ? newName : desc.name,
          type: desc.type,
          size: desc.size,
          content: desc.content,
          createdAt: now,
          modifiedAt: now,
        };
        await this.db.put(copy);
      }
    } else {
      let newName = entry.name;
      while (await this.db.getByPath(destPath + newName)) {
        const dotIdx = newName.lastIndexOf('.');
        if (dotIdx > 0) {
          newName = newName.slice(0, dotIdx) + ' (copy)' + newName.slice(dotIdx);
        } else {
          newName += ' (copy)';
        }
      }

      await this.db.put({
        path: destPath + newName,
        name: newName,
        type: 'file',
        content: entry.content,
        size: entry.size,
        createdAt: now,
        modifiedAt: now,
      });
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
