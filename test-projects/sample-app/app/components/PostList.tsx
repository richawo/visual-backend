"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";

export function PostList() {
  // Query to get published posts
  const posts = useQuery(api.posts.listPublished);

  // Mutations for post actions
  const createPost = useMutation(api.posts.create);
  const likePost = useMutation(api.posts.like);

  if (!posts) {
    return <div>Loading posts...</div>;
  }

  const handleCreate = () => {
    createPost({ title: "New Post", content: "Content here", authorId: "user123" });
  };

  return (
    <div className="post-list">
      <button onClick={handleCreate}>Create Post</button>
      {posts.map((post) => (
        <div key={post._id} className="post">
          <h2>{post.title}</h2>
          <p>{post.content}</p>
          <button onClick={() => likePost({ postId: post._id })}>
            Like ({post.likes})
          </button>
        </div>
      ))}
    </div>
  );
}
