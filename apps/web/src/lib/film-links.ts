/** Link phim chỉ sống 10 phút nên mỗi lần cần thì xin mới. */
export type FilmLinks = { video: string; subtitle: string };

export async function filmLinks(jobId: string): Promise<FilmLinks | undefined> {
  const response = await fetch(`/api/video-jobs/${jobId}/file`);
  return response.ok ? response.json() : undefined;
}

export async function downloadFilm(jobId: string, kind: keyof FilmLinks) {
  const links = await filmLinks(jobId);
  if (!links) return false;
  window.location.assign(`${links[kind]}?tai=1`);
  return true;
}
