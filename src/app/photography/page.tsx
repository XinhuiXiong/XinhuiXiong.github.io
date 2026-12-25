import './atlas.css';
import Gallery from '@/components/pages/Gallery';
import { getGallery } from '@/lib/gallery';

export const metadata = { title: 'Photography' };

export default async function Photography() {
  return <Gallery {...await getGallery()} mapToken={process.env.NEXT_PUBLIC_TIANDITU_KEY?.trim()}/>;
}
