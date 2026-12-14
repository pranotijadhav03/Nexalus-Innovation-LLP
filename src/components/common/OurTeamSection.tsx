import { useEffect, useState } from 'react';
import { initialTeamMembers } from '../../data/initialData';
import { getCachedTeamMembers, subscribeToTeamMembers } from '../../firebase/services';
import type { TeamMember } from '../../types';

interface OurTeamSectionProps {
  division?: 'all' | 'corporate' | 'nexalus-innovations' | 'am-distributors';
  brandId?: string;
  bgClassName?: string;
  theme?: 'light' | 'dark';
}

const stockPortraits = new Set(initialTeamMembers.map(member => member.image));

function TeamPortrait({ image, name }: Pick<TeamMember, 'image' | 'name'>) {
  const [failedImage, setFailedImage] = useState('');
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word.charAt(0)).join('');

  return (
    <div className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-xl border border-slate-200/70 bg-[radial-gradient(ellipse_at_top_left,#f5f9ff,#dae8fa)]">
      <span aria-hidden="true" className="text-6xl font-semibold tracking-tight text-blue-900/50">{initials}</span>
      {image && image !== failedImage && !stockPortraits.has(image) && (
        <img
          src={image}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full bg-slate-100 object-cover object-top"
          onError={() => setFailedImage(image)}
        />
      )}
    </div>
  );
}

export function OurTeamSection({
  division = 'all',
  brandId,
  bgClassName,
  theme = 'light',
}: OurTeamSectionProps) {
  const effectiveDivision = division === 'all' && brandId && brandId !== 'corporate' ? brandId : division;
  const [members, setMembers] = useState(() => getCachedTeamMembers(effectiveDivision));

  useEffect(() => subscribeToTeamMembers(setMembers, effectiveDivision), [effectiveDivision]);

  if (members.length === 0) return null;

  const isDark = theme === 'dark';
  const accent = isDark ? 'text-sky-300' : division === 'am-distributors' ? 'text-teal-700' : 'text-blue-700';
  const background = bgClassName || (isDark ? 'bg-slate-950' : 'bg-white');

  return (
    <section
      id="our-team"
      aria-labelledby="our-team-title"
      className={`scroll-mt-24 border-t border-slate-200/70 py-14 sm:py-20 ${background} ${isDark ? 'text-white' : 'text-slate-900'}`}
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 id="our-team-title" className="text-center text-3xl font-extrabold tracking-tight sm:text-4xl">
          Meet Our <span className={accent}>Team</span>
        </h2>
        <ul className="mt-9 grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] justify-items-center gap-x-8 gap-y-10 sm:mt-12">
          {members.map(member => (
            <li key={member.id} className="w-full max-w-sm">
              <TeamPortrait image={member.image} name={member.name} />
              <h3 className="mt-5 text-xl font-bold tracking-tight sm:text-2xl">{member.name}</h3>
              <p className={`mt-1.5 text-sm font-medium sm:text-base ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{member.role}</p>
              {member.specialty && (
                <p className={`mt-2 text-sm leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{member.specialty}</p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
