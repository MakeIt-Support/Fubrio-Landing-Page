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
                Two ways we can <span className="accent-italic">work together.</span>
              </>
            }
            description="We are a small team with a wide range of work. Most projects start as one thing and grow into more: a site becomes a portal, a bot becomes a platform, a test becomes a product."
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
                  Five steps from the <span className="accent-italic">first call</span> to launch.
                </>
              }
              description="Whether you need a simple website or a full product with accounts, payments and an admin area, the process is the same. Everything is written down, and you can review each part as it ships."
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
                Our products, and <span className="accent-italic">what we build for you.</span>
              </>
            }
            description="Our own products are live and free to try. The services list is the same team we use on client work, from a landing page to an AI gateway and the servers behind it."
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
                  Businesses, communities and <span className="accent-italic">our own</span> products.
                </>
              }
              description="We build for businesses that need software done right, for communities that need good tools, and for ourselves when an idea is worth building."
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
            description="Product updates, release notes, how we scope and price work, and what running a small studio from India looks like."
          />
          <Reveal>
            <Journal posts={posts} />
          </Reveal>
        </section>

        <section id="about" className="scroll-mt-20 border-y border-line bg-coal/30">
          <div className="shell py-20 sm:py-28">
            <SectionHead
              index="06"
              label="About Fubrio"
              title={
                <>
                  A small studio that <span className="accent-italic">finishes</span> things.
                </>
              }
              description="Fubrio exists to build useful, well made and accessible software. This website, our products and the tools behind them are built by the same team."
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
                The people behind <span className="accent-italic">Fubrio.</span>
              </>
            }
            description="A small team on purpose. The people who scope the work are the people who build it and answer your email."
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
                  Tell us what you need <span className="accent-italic">built.</span>
                </>
              }
              description="Start a project or ask about working with Fubrio. Every message goes to the studio and gets a reply from a real person, usually within one business day."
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
