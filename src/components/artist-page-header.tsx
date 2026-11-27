import type { ReactNode } from 'react';
import { RepostChainMark } from '@/components/public-layout';

type ArtistPageHeaderProps = {
  eyebrow: string;
  status: string;
  title: ReactNode;
  description: ReactNode;
  children: ReactNode;
};

export function ArtistPageHeader({ eyebrow, status, title, description, children }: ArtistPageHeaderProps) {
  return (
    <header className="sc-page-header">
      <div className="sc-page-header-content">
        <div className="sc-page-badge">
          <RepostChainMark className="h-3.5 w-3.5" />
          <span>{eyebrow}</span>
          <span className="sc-page-status">{status}</span>
        </div>
        <h1 className="sc-display sc-page-title">{title}</h1>
        <p className="sc-page-description">{description}</p>
      </div>
      <div className="sc-page-actions">{children}</div>
    </header>
  );
}
