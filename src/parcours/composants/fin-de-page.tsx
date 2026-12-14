/**
 * Holds the first paint until the end of the document is parsed, so the slide transition never shows a half page.
 * Render it as the LAST element of a page, with the id of a node that exists in that page:
 *   home: <FinDePage id="tr-fin" />         presentation: <FinDePage id="nf-miroir" /> (any late, always-present node)
 * It outputs <link rel="expect" href="#id" blocking="render"> (React hoists it into <head>) and, unless
 * `marqueur` is false, a hidden <i id> marker. Pass marqueur={false} when `id` already points at a real element.
 */
export default function FinDePage({ id, marqueur = true }: { id: string; marqueur?: boolean }) {
  return (
    <>
      {/* `blocking` is not in the React link typings yet */}
      <link rel="expect" href={`#${id}`} {...({ blocking: 'render' } as object)} />
      {marqueur && <i id={id} hidden />}
    </>
  );
}
