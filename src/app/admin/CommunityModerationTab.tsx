"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/client/lib/api";

interface CommunityAuthor {
  name: string;
  email: string | null;
  phone: string | null;
}

interface AdminCommunityPost {
  id: string;
  title: string;
  content: string;
  status: string;
  likeCount: number;
  commentCount: number;
  createdAt: string;
  author: CommunityAuthor;
}

interface AdminCommunityComment {
  id: string;
  content: string;
  status: string;
  createdAt: string;
  author: { name: string; email: string | null };
}

type StatusFilter = "ALL" | "PUBLISHED" | "HIDDEN";

export default function CommunityModerationTab() {
  const [posts, setPosts] = useState<AdminCommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [comments, setComments] = useState<AdminCommunityComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      const data = await apiFetch<{ posts: AdminCommunityPost[]; hasMore: boolean }>(
        `/api/admin/community/posts?${params.toString()}`,
        { method: "GET" }
      );
      setPosts(data.posts);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat data.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const fetchComments = useCallback(async (postId: string) => {
    setCommentsLoading(true);
    setComments([]);
    try {
      const data = await apiFetch<{ comments: AdminCommunityComment[] }>(
        `/api/admin/community/posts/${postId}/comments`,
        { method: "GET" }
      );
      setComments(data.comments);
    } catch (e) {
      setComments([]);
    } finally {
      setCommentsLoading(false);
    }
  }, []);

  const handleTogglePost = async (post: AdminCommunityPost) => {
    const next = post.status === "HIDDEN" ? "PUBLISHED" : "HIDDEN";
    try {
      await apiFetch<{ success: boolean }>(`/api/admin/community/posts/${post.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: next }),
      });
      setPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, status: next } : p))
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memperbarui status.");
    }
  };

  const handleDeletePost = async (post: AdminCommunityPost) => {
    if (!window.confirm(`Hapus postingan "${post.title}" beserta komentarnya?`)) return;
    try {
      await apiFetch<{ success: boolean }>(`/api/admin/community/posts/${post.id}`, {
        method: "DELETE",
      });
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
      if (expandedPostId === post.id) {
        setExpandedPostId(null);
        setComments([]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menghapus postingan.");
    }
  };

  const handleToggleComment = async (comment: AdminCommunityComment) => {
    const next = comment.status === "HIDDEN" ? "PUBLISHED" : "HIDDEN";
    try {
      await apiFetch<{ success: boolean }>(`/api/admin/community/comments/${comment.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: next }),
      });
      setComments((prev) =>
        prev.map((c) => (c.id === comment.id ? { ...c, status: next } : c))
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memperbarui komentar.");
    }
  };

  const filteredPosts = search.trim()
    ? posts.filter(
        (p) =>
          p.title.toLowerCase().includes(search.toLowerCase()) ||
          p.content.toLowerCase().includes(search.toLowerCase()) ||
          (p.author.name || "").toLowerCase().includes(search.toLowerCase())
      )
    : posts;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#f1f5f9] pb-4">
        <div>
          <h1 className="text-xl font-black text-[#047857]">Moderasi Komunitas</h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            Tinjau postingan ibu, sembunyikan konten tidak pantas, dan kelola komentar (moderasi pasca-tayang).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Cari judul / isi / penulis..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0F172A] placeholder-[#64748B] focus:border-[#047857] focus:outline-hidden"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-bold text-[#047857] focus:outline-hidden"
          >
            <option value="ALL">Semua ({posts.length})</option>
            <option value="PUBLISHED">PUBLISHED ({posts.filter((p) => p.status === "PUBLISHED").length})</option>
            <option value="HIDDEN">HIDDEN ({posts.filter((p) => p.status === "HIDDEN").length})</option>
          </select>
          <button
            onClick={fetchPosts}
            className="rounded-lg bg-[#047857] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#059669]"
          >
            Muat Ulang
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700">
          {error}
        </div>
      )}

      {loading && (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center">
          <p className="text-xs font-bold text-[#64748B]">Memuat postingan komunitas...</p>
        </div>
      )}

      {!loading && filteredPosts.length === 0 && (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center">
          <p className="text-xs font-bold text-[#64748B]">
            Tidak ada postingan dengan status &ldquo;{statusFilter}&rdquo;.
          </p>
        </div>
      )}

      <div className="grid gap-4">
        {filteredPosts.map((post) => (
          <div key={post.id} className="rounded-xl border border-[#f1f5f9] bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-sm font-black text-[#0F172A]">{post.title}</h2>
                <p className="mt-1 whitespace-pre-wrap text-xs text-[#64748B]">{post.content}</p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${
                  post.status === "HIDDEN" ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {post.status}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#64748B]">
              <span className="font-bold text-[#047857]">
                {post.author.name || "Ibu"}
                {post.author.email ? ` · ${post.author.email}` : ""}
              </span>
              {post.author.phone && <span>Telp/WA: {post.author.phone}</span>}
              <span>👍 {post.likeCount}</span>
              <span>💬 {post.commentCount}</span>
              <span className="font-mono">
                {new Date(post.createdAt).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>

            <div className="mt-3 flex items-center gap-2 border-t border-[#f1f5f9] pt-3">
              <button
                onClick={() => handleTogglePost(post)}
                className={`rounded px-3 py-1 text-xs font-bold ${
                  post.status === "HIDDEN"
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-300"
                    : "bg-amber-50 text-amber-800 border border-amber-300"
                }`}
              >
                {post.status === "HIDDEN" ? "Tampilkan" : "Sembunyikan"}
              </button>
              <button
                onClick={() => {
                  if (expandedPostId === post.id) {
                    setExpandedPostId(null);
                    setComments([]);
                  } else {
                    setExpandedPostId(post.id);
                    fetchComments(post.id);
                  }
                }}
                className="rounded border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                {expandedPostId === post.id ? "Tutup Komentar" : "Lihat Komentar"}
              </button>
              <button
                onClick={() => handleDeletePost(post)}
                className="ml-auto rounded border border-rose-200 bg-white px-3 py-1 text-xs font-bold text-rose-700 hover:bg-rose-50"
              >
                Hapus
              </button>
            </div>

            {expandedPostId === post.id && (
              <div className="mt-3 rounded-lg bg-[#f8fafc] p-3">
                {commentsLoading ? (
                  <p className="text-xs text-[#64748B]">Memuat komentar...</p>
                ) : comments.length === 0 ? (
                  <p className="text-xs text-[#64748B]">Belum ada komentar.</p>
                ) : (
                  <ul className="space-y-2">
                    {comments.map((comment) => (
                      <li key={comment.id} className="flex items-start justify-between gap-3 rounded border border-[#eef2f6] bg-white p-2.5">
                        <div className="min-w-0">
                          <p className="text-xs text-[#0F172A]">{comment.content}</p>
                          <p className="mt-0.5 text-[10px] text-[#64748B]">
                            {comment.author.name || "Ibu"}
                            {comment.author.email ? ` · ${comment.author.email}` : ""}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                              comment.status === "HIDDEN" ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {comment.status}
                          </span>
                          <button
                            onClick={() => handleToggleComment(comment)}
                            className="rounded border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50"
                          >
                            {comment.status === "HIDDEN" ? "Tampilkan" : "Sembunyikan"}
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
