import { preload } from 'react-dom';
import Shell from '@/components/site/Shell';
import Hero from '@/components/home/Hero';
import KeyHighlights from '@/components/home/KeyHighlights';
import Proof from '@/components/home/Proof';
import ActiveHarmonicFilter from '@/components/home/ActiveHarmonicFilter';
import HeatPump from '@/components/home/HeatPump';
import Products from '@/components/home/Products';
import Offer from '@/components/home/Offer';
import Sectors from '@/components/home/Sectors';
import About from '@/components/home/About';
import Insights from '@/components/home/Insights';
import ProductSheet from '@/components/home/ProductSheet';
import CaseSheet from '@/components/home/CaseSheet';
import CertViewer from '@/components/shared/CertViewer';

export const metadata = {
  title: 'Energy Savers — Power Quality and Energy Efficiency Solutions, Dubai',
  description: 'Energy Savers is a UAE based engineering company focusing on implementing Power Quality/HVAC/SCADA solutions to industrial and commercial clients.',
};

// Sections alternate ink and paper on purpose: hero, key highlights + proof, AHF, heat pump, bench,
// offer, sectors, About, insights, contact.
export default function Home() {
  // the hero's italic word: load it with the page, so it never shows in a stand-in face first
  preload('/assets/fonts/source-serif-4-italic-var.woff2', { as: 'font', type: 'font/woff2', crossOrigin: '' });
  return (
    <Shell home extra={<><ProductSheet /><CaseSheet /><CertViewer /></>}>
      <Hero />
      <KeyHighlights />
      <Proof />
      <ActiveHarmonicFilter />
      <HeatPump />
      <Products />
      <Offer />
      <Sectors />
      <About />
      <Insights />
    </Shell>
  );
}
