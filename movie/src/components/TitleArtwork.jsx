import { useState } from 'react';
import useResource from '../hooks/useResource';
import { image, title } from '../utils/tmdb';

export default function TitleArtwork({ item }) {
  const { data } = useResource(`${item.media_type}/${item.id}/images?include_image_language=en`);
  const [failed, setFailed] = useState(false);
  const logo = data?.logos.find(logo => logo.file_type === '.png') || data?.logos[0];
  return logo && !failed
    ? <img src={image(logo.file_path, 'w500')} alt={title(item)} onError={() => setFailed(true)} />
    : <span>{title(item)}</span>;
}
