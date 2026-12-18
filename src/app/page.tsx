import { getSiteData } from "@/lib/data";
import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { Marquee } from "@/components/Marquee";
import { SectionHead } from "@/components/SectionHead";
import { Reveal } from "@/components/Reveal";
import { Pillars } from "@/components/Pillars";
import { Process } from "@/components/Process";
import { Work } from "@/components/Work";
import { Model } from "@/components/Model";
import { Journal } from "@/components/Journal";
import { About } from "@/components/About";
import { Team } from "@/components/Team";
import { Contact } from "@/components/Contact";
import { Footer } from "@/components/Footer";

export default async function HomePage() {
  const { products, services, posts, team } = await getSiteData();

  return (
    <>
      <Nav />
      <main>
        <Hero
          stats={[
            { end: products.length, label: "Products we own and run", note: "FubriOne, Deoid and Bloom" },
            { end: 150, suffix: "+", label: "Slash commands in Bloom", note: "Free for every server" },
            { end: services.length, label: "Ways we can build for you", note: "From a site to full hosting" },
            { end: 24, suffix: "h", label: "Typical first reply", note: "Written scope before code" },
          ]}
        />
        <Marquee />

        <section id="services" className="shell scroll-mt-20 py-20 sm:py-28">
          <SectionHead
            index="01"
            label="What we do"
            title={
              <>
                One studio. A deliberately <span className="accent-italic">wide</span> bench.
              </>
            }
            description="We keep the team small and the range broad. Most projects start as one thing and end up as three: a site becomes a portal, a bot becomes a platform, an experiment becomes a product."
          />
          <Reveal>
            <Pillars />
          </Reveal>
        </section>

        <section id="process" className="scroll-mt-20 border-y border-line bg-coal/30">
          <div className="shell py-20 sm:py-28">
            <SectionHead
              index="02"
              label="How we work"
              title={
                <>
                  Five clear steps from <span className="accent-italic">first call</span> to upkeep.
                </>
              }
              description="Whether you need a marketing site in three weeks or a product with accounts, payments and an admin area, the process stays the same. Everything is written down, and you can review each slice as it ships."
            />
            <Reveal>
              <Process />
            </Reveal>
          </div>
        </section>

        <section id="work" className="shell scroll-mt-20 py-20 sm:py-28">
          <SectionHead
            index="03"
            label="Products and services"
            title={
              <>
                Things we finished, <span className="accent-italic">and still like.</span>
              </>
            }
            description="Our own products are live and free to try. The services list is the same bench we use on client work, from a landing page to an AI gateway and the servers underneath."
          />
          <Reveal>
            <Work products={products} services={services} />
          </Reveal>
        </section>

        <section id="model" className="scroll-mt-20 border-y border-line bg-coal/30">
          <div className="shell py-20 sm:py-28">
            <SectionHead
              index="04"
              label="Who we build for"
              title={
                <>
                  Clients, communities and <span className="accent-italic">our own</span> products.
                </>
              }
              description="Fubrio is a small software studio. We build for businesses that need software done right, for communities that need good tools, and for ourselves when an idea will not leave us alone."
            />
            <Reveal>
              <Model />
            </Reveal>
          </div>
        </section>

        <section id="journal" className="shell scroll-mt-20 py-20 sm:py-28">
          <SectionHead
            index="05"
            label="Journal"
            title={
              <>
                Notes from the <span className="accent-italic">studio.</span>
              </>
            }
            description="How we price and scope work, why our products are built the way they are, and what running a small studio from India actually looks like."
          />
          <Reveal>
            <Journal posts={posts} />
          </Reveal>
        </section>

        <section id="about" className="scroll-mt-20 border-y border-line bg-coal/30">
          <div className="shell py-20 sm:py-28">
            <SectionHead
              index="06"
              label="Foundation and goal"
              title={
                <>
                  Small studio. <span className="accent-italic">Serious</span> about what ships.
                </>
              }
              description="Fubrio exists to build useful, beautiful and accessible digital products. The platform itself is proof of the work: the website, the products and the tools behind them are built by the same hands."
            />
            <Reveal>
              <About />
            </Reveal>
          </div>
        </section>

        <section id="team" className="shell scroll-mt-20 py-20 sm:py-28">
          <SectionHead
            index="07"
            label="Founder and team"
            title={
              <>
                The people who <span className="accent-italic">build and answer.</span>
              </>
            }
            description="Leadership for Fubrio engineering, product and design. Small on purpose, so the people who scope the work are the people who deliver it."
          />
          <Reveal>
            <Team team={team} />
          </Reveal>
        </section>

        <section id="contact" className="scroll-mt-20 border-t border-line bg-coal/40">
          <div className="shell py-20 sm:py-28">
            <SectionHead
              index="08"
              label="Contact us"
              title={
                <>
                  Let&apos;s build something <span className="accent-italic">worth shipping.</span>
                </>
              }
              description="Tell us what you need built, or how you want to work with Fubrio. Every message goes straight to the studio and gets a reply from a real person."
            />
            <Reveal>
              <Contact />
            </Reveal>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
