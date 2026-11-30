'use client';

import { useLocale, useTranslations } from 'next-intl';
import { ArrowUpRight, Plus } from 'lucide-react';
import Image from 'next/image';
import { getProjects, getOtherProjects, type Project } from '@/lib/projects';

export default function FeaturedProjects() {
  const t = useTranslations('projects');
  const english = useLocale() === 'en';
  const projects = getProjects(english);
  const live = projects.filter((p) => p.kind === 'live');
  const tools = projects.filter((p) => p.kind === 'tool');
  const code = projects.filter((p) => p.kind === 'code');

  return (
    <section id="projects" className="snap-section relative py-24 lg:py-32">
      <div className="absolute top-0 left-6 right-6 h-px bg-border" />
      <div className="max-w-6xl mx-auto px-6 w-full">
        <div className="mb-12 max-w-2xl">
          <h2 className="font-display text-4xl lg:text-5xl font-bold tracking-tight">{t('title')}</h2>
          <p className="text-text-muted mt-5 leading-relaxed">{t('intro')}</p>
        </div>
        <h3 className="font-display text-sm uppercase tracking-[0.2em] text-text-muted mb-5">{t('groupLive')}</h3>
        <div className="space-y-6">
          {live.map((project, index) => (
            <article key={project.id} id={`project-${project.id}`} className="grid lg:grid-cols-[1.35fr_1fr] rounded-2xl bg-bg-surface border border-border overflow-hidden scroll-mt-24">
              <a href={project.link} target="_blank" rel="noopener noreferrer" aria-label={`${t('visitSite')} ${project.title}`} className={`group relative flex flex-col bg-bg-elevated ${index % 2 ? 'lg:order-2' : ''}`}>
                <div className="flex items-center gap-1.5 px-4 h-8 border-b border-border bg-bg-elevated" aria-hidden="true">
                  <span className="size-2.5 rounded-full bg-border" /><span className="size-2.5 rounded-full bg-border" /><span className="size-2.5 rounded-full bg-border" />
                  <span className="ml-3 text-[11px] text-text-muted truncate">{domain(project.link)}</span>
                </div>
                <div className="relative aspect-[16/10] lg:aspect-auto lg:flex-1 lg:min-h-80 overflow-hidden">
                  <Image src={project.image!} alt={`${t('screenshotOf')} ${project.title}`} fill sizes="(min-width: 1024px) 640px, 100vw" className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]" />
                </div>
              </a>
              <div className="p-6 lg:p-8 flex flex-col">
                <h4 className="font-display text-2xl font-bold">{project.title}</h4>
                <p className="text-text-muted text-sm leading-relaxed mt-3 mb-5">{project.description}</p>
                <Details project={project} problem={t('problem')} delivery={t('delivery')} />
                <Tags tags={project.tags} label={t('technologies')} />
                <a href={project.link} target="_blank" rel="noopener noreferrer" className="mt-6 self-start inline-flex items-center gap-2 min-h-11 px-5 rounded-full bg-text text-bg text-sm font-medium hover:bg-accent transition-colors">
                  {t('visitSite')} {domain(project.link)} <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-x-6 gap-y-12 mt-16">
          {[{ key: 'groupTools', items: tools }, { key: 'groupCode', items: code }].map((group) => (
            <div key={group.key}>
              <h3 className="font-display text-sm uppercase tracking-[0.2em] text-text-muted mb-5">{t(group.key)}</h3>
              <div className="space-y-4">
                {group.items.map((project) => (
                  <article key={project.id} id={`project-${project.id}`} className="p-6 rounded-2xl bg-bg-surface border border-border flex flex-col scroll-mt-24">
                    <h4 className="font-display text-xl font-bold">{project.title}</h4>
                    <p className="text-text-muted text-sm leading-relaxed mt-3 mb-5">{project.description}</p>
                    <Details project={project} problem={t('problem')} delivery={t('delivery')} />
                    <Tags tags={project.tags} label={t('technologies')} />
                    {project.link
                      ? <a href={project.link} target="_blank" rel="noopener noreferrer" className="mt-5 self-start inline-flex items-center gap-2 min-h-11 text-sm underline underline-offset-4 hover:text-text-muted">{t('viewCode')} <ArrowUpRight size={16} aria-hidden="true" /></a>
                      : project.privateCode && <p className="text-xs text-text-muted mt-5">{t('privateCode')} <a href="#contact" className="underline underline-offset-4 hover:text-text">{t('discuss')}</a></p>}
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-14 space-y-3">
          <h3 className="font-display text-xl mb-5">{t('also')}</h3>
          {getOtherProjects(english).map((group) => (
            <details key={group.id} className="group border border-border rounded-xl bg-bg-surface">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-5 p-5 min-h-16">
                <span><span className="font-display font-semibold block">{group.title}</span><span className="text-sm text-text-muted mt-1 block">{group.summary}</span></span>
                <Plus size={20} className="shrink-0 group-open:rotate-45 transition-transform" aria-hidden="true" />
              </summary>
              <div className="px-5 pb-6 grid md:grid-cols-2 gap-6">
                {group.projects.map((project) => (
                  <article key={project.title} className="border-l-2 border-border pl-4">
                    <h4 className="font-medium mb-2">{'link' in project ? <a href={project.link} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{project.title}</a> : project.title}</h4>
                    <p className="text-text-muted text-sm leading-relaxed mb-3">{project.description}</p>
                    <p className="text-text-muted text-xs">{project.tags.join(' · ')}</p>
                  </article>
                ))}
              </div>
            </details>
          ))}
        </div>
        <div className="mt-10 text-center"><a href="https://github.com/wael-chatoui" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 min-h-11 text-text-muted hover:text-text text-sm">{t('viewAll')} <ArrowUpRight size={16} aria-hidden="true" /></a></div>
      </div>
    </section>
  );
}

function domain(link?: string) {
  return link ? new URL(link).hostname.replace(/^www\./, '') : '';
}

function Details({ project, problem, delivery }: { project: Project; problem: string; delivery: string }) {
  if (!project.problem) return null;
  return (
    <dl className="space-y-4 text-sm mb-6">
      <div><dt className="font-medium mb-1">{problem}</dt><dd className="text-text-muted leading-relaxed">{project.problem}</dd></div>
      <div><dt className="font-medium mb-1">{delivery}</dt><dd className="text-text-muted leading-relaxed">{project.delivery}</dd></div>
    </dl>
  );
}

function Tags({ tags, label }: { tags: string[]; label: string }) {
  return (
    <ul aria-label={label} className="flex flex-wrap gap-2 mt-auto">
      {tags.map((tag) => <li key={tag} className="text-xs text-text-muted px-3 py-1 rounded-full border border-border">{tag}</li>)}
    </ul>
  );
}
