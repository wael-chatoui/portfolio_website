import { Fragment } from 'react';

/** Words of a title, each in its own <span> (the effects scale and reveal them), separated by a space. */
export function Mots({ mots }: { mots: string[] }) {
  return (
    <>
      {mots.map((m, i) => (
        <Fragment key={m}>
          {i > 0 && ' '}
          <span>{m}</span>
        </Fragment>
      ))}
    </>
  );
}
