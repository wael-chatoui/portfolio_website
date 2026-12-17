import '@/parcours/styles/projet.css';

// Shared structure of every presentation (bar, pinned scenes, ending). Each project imports its own CSS
// from src/parcours/projets/<slug>/ in its page, after this one.
export default function ProjetsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
