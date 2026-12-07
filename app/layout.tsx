import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Sprite Collection', description: 'Acompanhe sua coleção de Elementais do Fortnite Infinito.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="pt-BR"><body>{children}</body></html>; }
