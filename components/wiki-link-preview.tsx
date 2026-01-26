'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Loader2 } from 'lucide-react';

interface ArticleSummary {
  title: string;
  summary: string;
  image?: string;
}

// Extract Wikipedia title from URL
function extractWikiTitle(href: string): string | null {
  // Match patterns like /wiki/Title or https://en.wikipedia.org/wiki/Title
  const match = href.match(/\/wiki\/([^#?]+)/);
  if (match) {
    return decodeURIComponent(match[1].replace(/_/g, ' '));
  }
  return null;
}

interface PreviewPopupProps {
  title: string;
  position: { top: number; left: number };
  onClose: () => void;
}

function PreviewPopup({ title, position, onClose }: PreviewPopupProps) {
  const [preview, setPreview] = useState<ArticleSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchPreview = async () => {
      try {
        const res = await fetch(`/api/article/${encodeURIComponent(title)}`);
        if (res.ok) {
          const data = await res.json();
          setPreview({
            title: data.title || title,
            summary: data.summary || '',
            image: data.image,
          });
        }
      } catch (error) {
        console.error('Failed to fetch preview:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPreview();
  }, [title]);

  // Adjust position if popup goes off-screen
  const [adjustedPosition, setAdjustedPosition] = useState(position);

  useEffect(() => {
    if (popupRef.current) {
      const rect = popupRef.current.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      let newLeft = position.left;
      let newTop = position.top;

      // Check right edge
      if (position.left + rect.width > viewportWidth - 16) {
        newLeft = viewportWidth - rect.width - 16;
      }

      // Check bottom edge
      if (position.top + rect.height > viewportHeight + window.scrollY - 16) {
        newTop = position.top - rect.height - 40;
      }

      // Check left edge
      if (newLeft < 16) {
        newLeft = 16;
      }

      setAdjustedPosition({ top: newTop, left: newLeft });
    }
  }, [position, preview]);

  return createPortal(
    <div
      ref={popupRef}
      className="fixed z-[9999] w-80 bg-popover border border-border rounded-lg shadow-2xl overflow-hidden"
      style={{
        top: adjustedPosition.top,
        left: adjustedPosition.left,
        animation: 'fadeIn 0.15s ease-out'
      }}
      onMouseEnter={(e) => e.stopPropagation()}
      onMouseLeave={onClose}
    >
      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {isLoading ? (
        <div className="p-4 flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-sm">Loading preview...</span>
        </div>
      ) : preview ? (
        <>
          {preview.image && (
            <div className="h-28 overflow-hidden bg-muted">
              <img
                src={preview.image}
                alt={preview.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="p-3">
            <h4 className="font-semibold text-sm mb-2 text-foreground leading-tight">{preview.title}</h4>
            <p className="text-xs text-muted-foreground line-clamp-4 leading-relaxed">
              {preview.summary || 'No summary available.'}
            </p>
            <p className="text-xs text-accent-blue mt-2">Click to read full article →</p>
          </div>
        </>
      ) : (
        <div className="p-4">
          <h4 className="font-semibold text-sm text-foreground">{title}</h4>
          <p className="text-xs text-muted-foreground mt-1">Click to read article</p>
        </div>
      )}
    </div>,
    document.body
  );
}

interface WikiContentProps {
  html: string;
  className?: string;
}

export function WikiContent({ html, className = '' }: WikiContentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activePreview, setActivePreview] = useState<{
    title: string;
    position: { top: number; left: number };
  } | null>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const leaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleLinkMouseEnter = useCallback((e: MouseEvent) => {
    const target = e.target as HTMLAnchorElement;
    const title = target.getAttribute('data-wiki-title');

    if (!title) return;

    // Clear any pending leave timeout
    if (leaveTimeoutRef.current) {
      clearTimeout(leaveTimeoutRef.current);
      leaveTimeoutRef.current = null;
    }

    // Delay showing preview
    hoverTimeoutRef.current = setTimeout(() => {
      const rect = target.getBoundingClientRect();
      setActivePreview({
        title,
        position: {
          top: rect.bottom + window.scrollY + 8,
          left: rect.left,
        },
      });
    }, 400);
  }, []);

  const handleLinkMouseLeave = useCallback(() => {
    // Clear pending hover timeout
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }

    // Delay hiding to allow moving to popup
    leaveTimeoutRef.current = setTimeout(() => {
      setActivePreview(null);
    }, 200);
  }, []);

  const handleLinkClick = useCallback((e: MouseEvent) => {
    e.preventDefault();
    const target = e.target as HTMLAnchorElement;
    const title = target.getAttribute('data-wiki-title');

    if (title) {
      // Hide preview
      setActivePreview(null);
      // Navigate internally
      window.location.href = `/read/${encodeURIComponent(title)}`;
    }
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    // Parse the HTML and process links
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Find all Wikipedia links and mark them
    const links = doc.querySelectorAll('a[href*="wikipedia.org/wiki/"], a[href^="/wiki/"]');
    links.forEach((link) => {
      const href = link.getAttribute('href') || '';
      const title = extractWikiTitle(href);
      if (title) {
        link.setAttribute('data-wiki-link', 'true');
        link.setAttribute('data-wiki-title', title);
        link.classList.add('wiki-internal-link');
      }
    });

    // Set the processed HTML
    containerRef.current.innerHTML = doc.body.innerHTML;

    // Add event listeners for wiki links
    const wikiLinks = containerRef.current.querySelectorAll('[data-wiki-link="true"]');
    wikiLinks.forEach((link) => {
      const anchorLink = link as HTMLAnchorElement;
      anchorLink.style.cursor = 'pointer';
      anchorLink.addEventListener('click', handleLinkClick);
      anchorLink.addEventListener('mouseenter', handleLinkMouseEnter);
      anchorLink.addEventListener('mouseleave', handleLinkMouseLeave);
    });

    // Cleanup
    return () => {
      wikiLinks.forEach((link) => {
        const anchorLink = link as HTMLAnchorElement;
        anchorLink.removeEventListener('click', handleLinkClick);
        anchorLink.removeEventListener('mouseenter', handleLinkMouseEnter);
        anchorLink.removeEventListener('mouseleave', handleLinkMouseLeave);
      });

      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
      if (leaveTimeoutRef.current) clearTimeout(leaveTimeoutRef.current);
    };
  }, [html, handleLinkClick, handleLinkMouseEnter, handleLinkMouseLeave]);

  const closePreview = useCallback(() => {
    if (leaveTimeoutRef.current) {
      clearTimeout(leaveTimeoutRef.current);
    }
    leaveTimeoutRef.current = setTimeout(() => {
      setActivePreview(null);
    }, 200);
  }, []);

  return (
    <>
      <div
        ref={containerRef}
        className={className}
      />

      {activePreview && (
        <PreviewPopup
          title={activePreview.title}
          position={activePreview.position}
          onClose={closePreview}
        />
      )}
    </>
  );
}
