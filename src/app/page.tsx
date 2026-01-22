'use client';
import dynamic from 'next/dynamic';

const VisualEditor = dynamic(() => import('@/components/Editor/VisualEditor'), {
  ssr: false,
  loading: () => <p></p>
});

export default function Home() {
  return <VisualEditor />;
}
