import { Navbar } from "@/components/marketing/Navbar";
import { Hero } from "@/components/marketing/Hero";
import { WhyNakshatra } from "@/components/marketing/WhyNakshatra";
import { Services } from "@/components/marketing/Services";
import { Portfolio } from "@/components/marketing/Portfolio";
import { Process } from "@/components/marketing/Process";
import { Testimonials } from "@/components/marketing/Testimonials";
import { Contact } from "@/components/marketing/Contact";
import { Footer } from "@/components/marketing/Footer";

export default function Home() {
  return (
    <main id="top">
      <Navbar />
      <Hero />
      <WhyNakshatra />
      <Services />
      <Portfolio />
      <Process />
      <Testimonials />
      <Contact />
      <Footer />
    </main>
  );
}
