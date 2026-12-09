export interface PreviewInfo {
  embedUrl: string;
  isFolder: boolean;
  isVideo: boolean;
  kindLabel: string;
}

export function resolveAssetUrl(rawUrl: string): string {
  if (/^(https?:|mailto:|tel:|data:|blob:)/i.test(rawUrl)) return rawUrl;
  const base =
    typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL
      ? import.meta.env.BASE_URL
      : '/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}${rawUrl.replace(/^\.?\//, '')}`;
}

export function getPreviewInfo(
  rawUrl: string,
  folderMode: 'list' | 'grid' = 'list'
): PreviewInfo | null {
  if (!/^https?:/i.test(rawUrl) && rawUrl.toLowerCase().endsWith('.pdf')) {
    return {
      embedUrl: resolveAssetUrl(rawUrl),
      isFolder: false,
      isVideo: false,
      kindLabel: 'Tài liệu PDF',
    };
  }

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;

    const host = parsed.hostname;
    const path = parsed.pathname;

    if (host === 'drive.google.com') {
      const fileMatch = path.match(/^\/file\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)/);
      if (fileMatch) {
        return {
          embedUrl: `https://drive.google.com/file/d/${fileMatch[1]}/preview`,
          isFolder: false,
          isVideo: false,
          kindLabel: 'Google Drive',
        };
      }
      const folderMatch = path.match(/^\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]+)/);
      if (folderMatch) {
        return {
          embedUrl: `https://drive.google.com/embeddedfolderview?id=${folderMatch[1]}#${folderMode}`,
          isFolder: true,
          isVideo: false,
          kindLabel: 'Thư mục Drive',
        };
      }
      if (path === '/open' || path === '/uc') {
        const id = parsed.searchParams.get('id');
        if (id && /^[a-zA-Z0-9_-]+$/.test(id)) {
          return {
            embedUrl: `https://drive.google.com/file/d/${id}/preview`,
            isFolder: false,
            isVideo: false,
            kindLabel: 'Google Drive',
          };
        }
      }
    }

    if (host === 'docs.google.com') {
      if (path === '/folderview') {
        const id = parsed.searchParams.get('id');
        if (id && /^[a-zA-Z0-9_-]+$/.test(id)) {
          return {
            embedUrl: `https://drive.google.com/embeddedfolderview?id=${id}#${folderMode}`,
            isFolder: true,
            isVideo: false,
            kindLabel: 'Thư mục Drive',
          };
        }
      }
      const docMatch = path.match(/^\/document\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)/);
      if (docMatch) {
        return {
          embedUrl: `https://docs.google.com/document/d/${docMatch[1]}/preview`,
          isFolder: false,
          isVideo: false,
          kindLabel: 'Google Docs',
        };
      }
      const sheetMatch = path.match(/^\/spreadsheets\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)/);
      if (sheetMatch) {
        return {
          embedUrl: `https://docs.google.com/spreadsheets/d/${sheetMatch[1]}/htmlembed`,
          isFolder: false,
          isVideo: false,
          kindLabel: 'Google Sheets',
        };
      }
      const slideMatch = path.match(/^\/presentation\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)/);
      if (slideMatch) {
        return {
          embedUrl: `https://docs.google.com/presentation/d/${slideMatch[1]}/embed`,
          isFolder: false,
          isVideo: false,
          kindLabel: 'Google Slides',
        };
      }
      const formMatch = path.match(/^\/forms\/(?:u\/\d+\/)?d\/(e\/[a-zA-Z0-9_-]+|[a-zA-Z0-9_-]+)/);
      if (formMatch) {
        return {
          embedUrl: `https://docs.google.com/forms/d/${formMatch[1]}/viewform?embedded=true`,
          isFolder: false,
          isVideo: false,
          kindLabel: 'Google Forms',
        };
      }
    }

    if (host === 'www.youtube.com' || host === 'youtube.com') {
      const videoId = parsed.searchParams.get('v');
      if (path === '/watch' && videoId && /^[a-zA-Z0-9_-]+$/.test(videoId)) {
        return {
          embedUrl: `https://www.youtube.com/embed/${videoId}`,
          isFolder: false,
          isVideo: true,
          kindLabel: 'Video YouTube',
        };
      }
    }

    if (host === 'youtu.be') {
      const videoId = path.replace(/^\/+/, '').split('/')[0];
      if (videoId && /^[a-zA-Z0-9_-]+$/.test(videoId)) {
        return {
          embedUrl: `https://www.youtube.com/embed/${videoId}`,
          isFolder: false,
          isVideo: true,
          kindLabel: 'Video YouTube',
        };
      }
    }

    return null;
  } catch {
    return null;
  }
}
