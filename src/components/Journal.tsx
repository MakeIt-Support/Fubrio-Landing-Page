"use client";

import { useCallback, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Clock } from "lucide-react";
import type { Post } from "@/lib/types";
import { Modal } from "./Modal";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatDate(iso: string) {
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return iso;
  return `${parts[2]} ${MONTHS[parts[1] - 1]} ${parts[0]}`;
}

function PostCard({ post, onOpen }: { post: Post; onOpen?: (post: Post) => void }) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-full border border-line bg-white/[0.03] px-3 py-1 font-mono text-[9.5px] uppercase tracking-[0.16em] text-copper">
          {post.tag}
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-fog">
          <Clock className="h-3 w-3" />
          {post.readTime} min read
        </span>
      </div>

      <h3 className="mt-5 font-display text-[1.45rem] font-medium leading-[1.12] tracking-[-0.03em] text-bone">
        {post.title}
      </h3>
      <p className="mt-3 flex-1 text-[13.5px] leading-relaxed text-fog">{post.excerpt}</p>

      <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
        <time dateTime={post.date} className="font-mono text-[10px] uppercase tracking-[0.14em] text-fog">
          {formatDate(post.date)}
        </time>
        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-mist transition group-hover:text-copper">
          Read note
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </div>
    </>
  );

  if (onOpen) {
    return (
      <button
        type="button"
        onClick={() => onOpen(post)}
        className="panel card-lift group flex h-full w-full flex-col p-6 text-left"
        aria-label={`Read ${post.title}`}
      >
        {body}
      </button>
    );
  }

  return <figure className="panel flex h-full flex-col p-6">{body}</figure>;
}

export function Journal({ posts }: { posts: Post[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dot, setDot] = useState(0);
  const [wallOpen, setWallOpen] = useState(false);
  const [activePost, setActivePost] = useState<Post | null>(null);
  const [readerOpen, setReaderOpen] = useState(false);

  const dots = Math.max(2, Math.min(posts.length, 6));

  const scrollByCard = useCallback((direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>("[data-post-card]");
    const amount = card ? card.offsetWidth + 16 : track.clientWidth * 0.8;
    track.scrollBy({ left: amount * direction, behavior: "smooth" });
  }, []);

  const onScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const max = track.scrollWidth - track.clientWidth;
    if (max <= 0) return;
    const ratio = Math.min(Math.max(track.scrollLeft / max, 0), 1);
    setDot(Math.round(ratio * (dots - 1)));
  }, []);

  const goToDot = (index: number) => {
    const track = trackRef.current;
    if (!track) return;
    const max = track.scrollWidth - track.clientWidth;
    track.scrollTo({ left: (max * index) / (dots - 1), behavior: "smooth" });
  };

  const readPost = (post: Post) => {
    setActivePost(post);
    setWallOpen(false);
    setReaderOpen(true);
  };

  return (
    <div className="mt-10">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <p className="max-w-xl text-[14px] leading-relaxed text-fog">
          Notes on what we shipped, what broke and how we price and run the studio. Written by the people doing
          the work.
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            aria-label="Previous notes"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-line text-mist transition hover:border-white/25 hover:bg-white/[0.05] hover:text-bone"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            aria-label="Next notes"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-line text-mist transition hover:border-white/25 hover:bg-white/[0.05] hover:text-bone"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        onScroll={onScroll}
        className="no-scrollbar -mx-5 mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10"
      >
        {posts.map((post) => (
          <div
            key={post.id}
            data-post-card
            className="flex w-[86%] shrink-0 snap-start sm:w-[47%] lg:w-[31.5%]"
          >
            <PostCard post={post} onOpen={readPost} />
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-col items-center justify-between gap-5 sm:flex-row">
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Journal pages">
          {Array.from({ length: dots }).map((_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => goToDot(index)}
              aria-label={`Go to journal page ${index + 1}`}
              aria-current={dot === index ? "true" : undefined}
              className={`h-2 rounded-full transition-all ${
                dot === index ? "w-7 bg-bone" : "w-2 bg-white/15 hover:bg-white/35"
              }`}
            />
          ))}
        </div>

        <button type="button" onClick={() => setWallOpen(true)} className="btn-ghost">
          Read all {posts.length} notes
          <ArrowUpRight className="h-4 w-4" />
        </button>
      </div>

      <Modal
        open={wallOpen}
        onClose={() => setWallOpen(false)}
        eyebrow="Journal"
        title="All notes from the studio"
        wide
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} onOpen={readPost} />
          ))}
        </div>
      </Modal>

      <Modal
        open={readerOpen}
        onClose={() => {
          setReaderOpen(false);
          setActivePost(null);
        }}
        eyebrow={activePost ? `${activePost.tag} / ${formatDate(activePost.date)}` : "Journal"}
        title={activePost?.title ?? ""}
      >
        {activePost ? (
          <div>
            <div className="flex items-center gap-3 border-b border-line pb-5 text-[12px] text-fog">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em]">
                <Clock className="h-3 w-3" />
                {activePost.readTime} min read
              </span>
              <span className="text-white/15">/</span>
              <span>By the Fubrio team</span>
            </div>
            <div className="mt-6 whitespace-pre-line text-[15px] leading-[1.8] text-mist">
              {activePost.content}
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
              <p className="text-[12.5px] text-fog">Have a project like this in mind?</p>
              <button
                type="button"
                onClick={() => {
                  setReaderOpen(false);
                  setActivePost(null);
                  window.dispatchEvent(new CustomEvent("fubrio:role", { detail: "project" }));
                  document.getElementById("contact")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  window.history.replaceState(null, "", "#contact");
                }}
                className="btn-primary"
              >
                Start a project
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
