// What customers have said about Promptless, word for word.
import type { ImageMetadata } from 'astro';

import alanImg from '../../assets/site/alan.jpeg';
import moImg from '../../assets/site/mo.jpeg';
import aaronImg from '../../assets/site/aaron.jpeg';
import eduardoImg from '../../assets/site/eduardo.jpeg';
import nicholasImg from '../../assets/site/nicholas.jpeg';

export interface Testimonial {
  quote: string;
  /** One whole sentence of the quote, for places with room for only that. */
  short?: string;
  author: string;
  title: string;
  company: string;
  companyLogo: ImageMetadata | string;
  image: ImageMetadata;
}

export const TESTIMONIALS: Testimonial[] = [
  {
    quote:
      'Promptless dramatically speeds up my time-to-first-draft. My team literally calls me a 10x tech writer.',
    short: 'My team literally calls me a 10x tech writer.',
    author: 'Mo King',
    title: 'Senior Technical Writer',
    company: 'Runpod',
    companyLogo: '/site/logos/runpod.png',
    image: moImg,
  },
  {
    quote:
      'This is the most "make something people want" feature I have ever seen. It solves my problem in a better way than I thought would be possible.',
    short: 'This is the most "make something people want" feature I have ever seen.',
    author: 'Alan Mond',
    title: 'Docs Maintainer',
    company: 'Bazel',
    companyLogo: '/site/logos/bazel-icon.png',
    image: alanImg,
  },
  {
    quote:
      "Promptless updates every relevant section of our docs, catching both the latest changes and old spots we'd missed. It feels like magic.",
    short: 'It feels like magic.',
    author: 'Aaron Levin',
    title: 'Founding Solutions Engineer',
    company: 'Vellum',
    companyLogo: '/site/logos/vellum-icon.svg',
    image: aaronImg,
  },
  {
    quote: 'I love your product. It works incredibly well and basically pays for itself right away.',
    author: 'Eduardo Soubihe',
    title: 'CTO',
    company: 'Latitude.sh',
    companyLogo: '/site/logos/latitude.svg',
    image: eduardoImg,
  },
  {
    quote: "Promptless is a solo tech writer's godsend.",
    author: 'Nicholas DeWald',
    title: 'Head of Developer Docs',
    company: 'Prove',
    companyLogo: '/site/logos/prove-icon.svg',
    image: nicholasImg,
  },
];
