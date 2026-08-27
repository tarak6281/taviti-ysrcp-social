import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://pnupgbyfbvqegrcnmjoe.supabase.co";
const SUPABASE_KEY = "sb_publishable_D87k85vwnW5rn8n4T4bOBA_338Bd7fy";

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const ADMIN_ID =
  "7d954b23-d596-4426-bcf5-e0b13a788340";

const loginBtn = document.getElementById("loginBtn");
const adminPanel = document.getElementById("adminPanel");
const publishBtn = document.getElementById("publishBtn");
const postContent = document.getElementById("postContent");
const imageUrl = document.getElementById("imageUrl");
const postsContainer = document.getElementById("posts");

/* --------------------------------
   Visitor ID
-------------------------------- */

let visitorId = localStorage.getItem("visitor_id");

if (!visitorId) {
  visitorId =
    crypto.randomUUID();

  localStorage.setItem(
    "visitor_id",
    visitorId
  );
}


/* --------------------------------
   Admin session
-------------------------------- */

let adminSession = null;


/* --------------------------------
   Admin Login
-------------------------------- */

async function adminLogin() {

  const email =
    prompt("Admin Email:");

  if (!email) return;

  const password =
    prompt("Admin Password:");

  if (!password) return;

  const { data, error } =
    await supabase.auth.signInWithPassword({
      email,
      password
    });

  if (error) {

    alert(
      "Login failed: " +
      error.message
    );

    return;
  }

  if (
    data.user.id !== ADMIN_ID
  ) {

    await supabase.auth.signOut();

    alert(
      "ఈ accountకి Admin permission లేదు."
    );

    return;
  }

  adminSession = data.user;

  adminPanel.classList.remove(
    "hidden"
  );

  loginBtn.textContent =
    "Admin Logout";
}


/* --------------------------------
   Admin Logout
-------------------------------- */

async function adminLogout() {

  await supabase.auth.signOut();

  adminSession = null;

  adminPanel.classList.add(
    "hidden"
  );

  loginBtn.textContent =
    "Admin Login";
}


/* --------------------------------
   Login button
-------------------------------- */

loginBtn.addEventListener(
  "click",
  async () => {

    if (adminSession) {

      await adminLogout();

    } else {

      await adminLogin();

    }

  }
);


/* --------------------------------
   Load Posts
-------------------------------- */

async function loadPosts() {

  postsContainer.innerHTML =
    "<p>పోస్టులు లోడ్ అవుతున్నాయి...</p>";


  const {
    data: posts,
    error
  } = await supabase
    .from("posts")
    .select(`
      id,
      user_id,
      content,
      image_url,
      created_at,
      profiles (
        username,
        full_name
      )
    `)
    .order(
      "created_at",
      {
        ascending: false
      }
    );


  if (error) {

    postsContainer.innerHTML =
      `<p>పోస్టులు లోడ్ కాలేదు: ${error.message}</p>`;

    return;
  }


  if (
    !posts ||
    posts.length === 0
  ) {

    postsContainer.innerHTML =
      "<p>ఇంకా పోస్టులు లేవు.</p>";

    return;
  }


  postsContainer.innerHTML = "";


  for (
    const post of posts
  ) {

    await renderPost(post);

  }

}


/* --------------------------------
   Render Post
-------------------------------- */

async function renderPost(
  post
) {

  const {
    data: likes
  } = await supabase
    .from("post_likes")
    .select(
      "visitor_id"
    )
    .eq(
      "post_id",
      post.id
    );


  const {
    data: comments
  } = await supabase
    .from("comments")
    .select(`
      id,
      content,
      visitor_id,
      created_at
    `)
    .eq(
      "post_id",
      post.id
    )
    .order(
      "created_at",
      {
        ascending: true
      }
    );


  const likeCount =
    likes
      ? likes.length
      : 0;


  const liked =
    likes?.some(
      like =>
        like.visitor_id ===
        visitorId
    );


  const author =
    post.profiles?.full_name ||
    post.profiles?.username ||
    "తవిటి తారకరామారావు";


  const article =
    document.createElement(
      "article"
    );

  article.className =
    "post";


  let imageHTML = "";


  if (post.image_url) {

    imageHTML = `
      <img
        class="post-image"
        src="${post.image_url}"
        alt="Post image"
      >
    `;

  }


  let commentsHTML = "";


  if (
    comments &&
    comments.length
  ) {

    commentsHTML =
      comments.map(
        comment => {

          return `
            <div
              style="
                background:#f1f1f1;
                padding:10px;
                margin-top:8px;
                border-radius:8px;
              "
            >

              <strong>
                Visitor
              </strong>

              <div>
                ${comment.content}
              </div>

              ${
                comment.visitor_id ===
                visitorId

                ?

                `
                <button
                  class="delete-comment"
                  data-id="${comment.id}"
                  style="
                    margin-top:5px;
                    background:#ddd;
                    color:#222;
                    padding:5px 9px;
                  "
                >
                  తొలగించు
                </button>
                `

                :

                ""
              }

            </div>
          `;

        }
      ).join("");

  }


  article.innerHTML = `

    ${imageHTML}

    <div class="post-content">

      <div>

        <span class="post-author">
          ${author}
        </span>

        <span class="post-date">
          ${new Date(
            post.created_at
          ).toLocaleString(
            "te-IN"
          )}
        </span>

      </div>


      <div class="post-text">
        ${post.content || ""}
      </div>


      <div class="post-actions">

        <button
          class="like-button"
          data-id="${post.id}"
        >
          ${
            liked
              ? "❤️"
              : "🤍"
          }

          ${likeCount}

          Likes
        </button>

        ${
          adminSession &&
          adminSession.id ===
          ADMIN_ID

          ?

          `
          <button
            class="delete-post"
            data-id="${post.id}"
          >
            🗑️ Delete
          </button>
          `

          :

          ""
        }

      </div>


      <div
        style="
          margin-top:15px;
        "
      >

        <strong>
          💬 Comments
        </strong>

        ${commentsHTML}

      </div>


      <div
        style="
          display:flex;
          gap:8px;
          margin-top:12px;
        "
      >

        <input
          class="comment-input"
          type="text"
          placeholder="కామెంట్ రాయండి..."
          style="
            flex:1;
            padding:10px;
            border:1px solid #ccc;
            border-radius:8px;
          "
        >

        <button
          class="comment-button"
        >
          పంపు
        </button>

      </div>

    </div>

  `;


  /* Like */

  const likeButton =
    article.querySelector(
      ".like-button"
    );


  likeButton.addEventListener(
    "click",
    () =>
      toggleLike(post.id)
  );


  /* Comment */

  const commentButton =
    article.querySelector(
      ".comment-button"
    );


  commentButton.addEventListener(
    "click",
    async () => {

      const input =
        article.querySelector(
          ".comment-input"
        );

      const text =
        input.value.trim();

      if (!text) return;

      await addComment(
        post.id,
        text
      );

    }
  );


  /* Delete Comment */

  article
    .querySelectorAll(
      ".delete-comment"
    )
    .forEach(button => {

      button.addEventListener(
        "click",
        () =>
          deleteComment(
            button.dataset.id
          )
      );

    });


  /* Delete Post */

  const deletePostButton =
    article.querySelector(
      ".delete-post"
    );


  if (deletePostButton) {

    deletePostButton.addEventListener(
      "click",
      () =>
        deletePost(
          post.id
        )
    );

  }


  postsContainer.appendChild(
    article
  );

}


/* --------------------------------
   Like
-------------------------------- */

async function toggleLike(
  postId
) {

  const {
    data: existing
  } = await supabase
    .from("post_likes")
    .select("post_id")
    .eq(
      "post_id",
      postId
    )
    .eq(
      "visitor_id",
      visitorId
    )
    .maybeSingle();


  if (existing) {

    await supabase
      .from("post_likes")
      .delete()
      .eq(
        "post_id",
        postId
      )
      .eq(
        "visitor_id",
        visitorId
      );

  } else {

    await supabase
      .from("post_likes")
      .insert({

        post_id:
          postId,

        visitor_id:
          visitorId

      });

  }


  await loadPosts();

}


/* --------------------------------
   Add Comment
-------------------------------- */

async function addComment(
  postId,
  content
) {

  const {
    error
  } = await supabase
    .from("comments")
    .insert({

      post_id:
        postId,

      visitor_id:
        visitorId,

      content:
        content

    });


  if (error) {

    alert(
      "Comment failed: " +
      error.message
    );

    return;
  }


  await loadPosts();

}


/* --------------------------------
   Delete Comment
-------------------------------- */

async function deleteComment(
  commentId
) {

  if (
    !confirm(
      "ఈ కామెంట్‌ను తొలగించాలా?"
    )
  ) return;


  const {
    error
  } = await supabase
    .from("comments")
    .delete()
    .eq(
      "id",
      commentId
    )
    .eq(
      "visitor_id",
      visitorId
    );


  if (error) {

    alert(error.message);

    return;
  }


  await loadPosts();

}


/* --------------------------------
   Admin Create Post
-------------------------------- */

publishBtn.addEventListener(
  "click",
  async () => {

    if (
      !adminSession ||
      adminSession.id !==
      ADMIN_ID
    ) {

      alert(
        "Admin మాత్రమే Post చేయగలరు."
      );

      return;
    }


    const content =
      postContent.value.trim();


    const image =
      imageUrl.value.trim();


    if (!content) {

      alert(
        "Post content రాయండి."
      );

      return;
    }


    const {
      error
    } = await supabase
      .from("posts")
      .insert({

        user_id:
          ADMIN_ID,

        content:
          content,

        image_url:
          image || null

      });


    if (error) {

      alert(
        "Post failed: " +
        error.message
      );

      return;
    }


    postContent.value = "";

    imageUrl.value = "";


    await loadPosts();

  }
);


/* --------------------------------
   Admin Delete Post
-------------------------------- */

async function deletePost(
  postId
) {

  if (
    !adminSession ||
    adminSession.id !==
    ADMIN_ID
  ) return;


  if (
    !confirm(
      "ఈ పోస్టును తొలగించాలా?"
    )
  ) return;


  const {
    error
  } = await supabase
    .from("posts")
    .delete()
    .eq(
      "id",
      postId
    );


  if (error) {

    alert(error.message);

    return;
  }


  await loadPosts();

}


/* --------------------------------
   Start
-------------------------------- */

adminPanel.classList.add(
  "hidden"
);

loadPosts();import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

/* ==============================
   SUPABASE CONNECTION
================================ */

const SUPABASE_URL =
  "https://pnupgbyfbvqegrcnmjoe.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_D87k85vwnW5rn8n4T4bOBA_338Bd7fy";

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);


/* ==============================
   ADMIN USER
================================ */

const ADMIN_ID =
  "7d954b23-d596-4426-bcf5-e0b13a788340";

let currentUser = null;


/* ==============================
   ELEMENTS
================================ */

const loginBtn =
  document.getElementById("loginBtn");

const adminPanel =
  document.getElementById("adminPanel");

const publishBtn =
  document.getElementById("publishBtn");

const postContent =
  document.getElementById("postContent");

const imageUrl =
  document.getElementById("imageUrl");

const postsContainer =
  document.getElementById("posts");


/* ==============================
   GET CURRENT USER
================================ */

async function checkUser() {

  const {
    data: { user }
  } = await supabase.auth.getUser();

  currentUser = user;

  updateUI();

}


/* ==============================
   UPDATE UI
================================ */

function updateUI() {

  if (currentUser) {

    loginBtn.textContent = "లాగౌట్";

  } else {

    loginBtn.textContent = "లాగిన్";

  }


  if (
    currentUser &&
    currentUser.id === ADMIN_ID
  ) {

    adminPanel.classList.remove("hidden");

  } else {

    adminPanel.classList.add("hidden");

  }

}


/* ==============================
   LOGIN
================================ */

async function login() {

  const email =
    prompt("మీ Email ఇవ్వండి:");

  if (!email) return;


  const password =
    prompt("మీ Password ఇవ్వండి:");

  if (!password) return;


  const {
    error
  } =
    await supabase.auth.signInWithPassword({
      email,
      password
    });


  if (error) {

    alert(
      "Login failed: " +
      error.message
    );

    return;

  }


  await checkUser();

  await loadPosts();

}


/* ==============================
   LOGOUT
================================ */

async function logout() {

  await supabase.auth.signOut();

  currentUser = null;

  updateUI();

  loadPosts();

}


/* ==============================
   LOGIN BUTTON
================================ */

loginBtn.addEventListener(
  "click",
  async () => {

    if (currentUser) {

      await logout();

    } else {

      await login();

    }

  }
);


/* ==============================
   LOAD POSTS
================================ */

async function loadPosts() {

  postsContainer.innerHTML =
    "<p>పోస్టులు లోడ్ అవుతున్నాయి...</p>";


  const {
    data: posts,
    error
  } =
    await supabase
      .from("posts")
      .select(`
        id,
        user_id,
        content,
        image_url,
        created_at,
        profiles (
          username,
          full_name
        )
      `)
      .order(
        "created_at",
        { ascending: false }
      );


  if (error) {

    postsContainer.innerHTML =
      `<p>పోస్టులు లోడ్ కాలేదు: ${error.message}</p>`;

    return;

  }


  if (!posts || posts.length === 0) {

    postsContainer.innerHTML =
      "<p>ఇంకా పోస్టులు లేవు.</p>";

    return;

  }


  postsContainer.innerHTML = "";


  for (const post of posts) {

    await renderPost(post);

  }

}


/* ==============================
   RENDER POST
================================ */

async function renderPost(post) {

  const {
    data: likes
  } =
    await supabase
      .from("post_likes")
      .select("user_id")
      .eq(
        "post_id",
        post.id
      );


  const {
    data: comments
  } =
    await supabase
      .from("comments")
      .select(`
        id,
        user_id,
        content,
        created_at,
        profiles (
          username,
          full_name
        )
      `)
      .eq(
        "post_id",
        post.id
      )
      .order(
        "created_at",
        { ascending: true }
      );


  const likeCount =
    likes ? likes.length : 0;


  let liked = false;


  if (currentUser && likes) {

    liked =
      likes.some(
        like =>
          like.user_id ===
          currentUser.id
      );

  }


  const author =
    post.profiles?.full_name ||
    post.profiles?.username ||
    "తవిటి తారకరామారావు";


  const postElement =
    document.createElement("article");


  postElement.className =
    "post";


  let imageHTML = "";


  if (post.image_url) {

    imageHTML = `
      <img
        class="post-image"
        src="${post.image_url}"
        alt="Post image"
      >
    `;

  }


  let commentsHTML = "";


  if (comments && comments.length > 0) {

    commentsHTML =
      comments.map(comment => {

        const commentAuthor =
          comment.profiles?.full_name ||
          comment.profiles?.username ||
          "User";


        return `
          <div class="comment">

            <strong>
              ${commentAuthor}
            </strong>

            <div>
              ${comment.content}
            </div>

            ${
              currentUser &&
              currentUser.id === comment.user_id
              ?

              `<button
                class="delete-comment"
                data-id="${comment.id}"
              >
                తొలగించు
              </button>`

              :

              ""

            }

          </div>
        `;

      }).join("");

  }


  postElement.innerHTML = `

    ${imageHTML}

    <div class="post-content">

      <div>

        <span class="post-author">
          ${author}
        </span>

        <span class="post-date">
          ${new Date(
            post.created_at
          ).toLocaleString("te-IN")}
        </span>

      </div>


      <div class="post-text">
        ${post.content || ""}
      </div>


      <div class="post-actions">

        <button
          class="like-button"
          data-id="${post.id}"
        >
          ${liked ? "❤️" : "🤍"}
          ${likeCount}
        </button>


        ${
          currentUser &&
          currentUser.id === ADMIN_ID

          ?

          `<button
            class="delete-post"
            data-id="${post.id}"
          >
            🗑️ Delete
          </button>`

          :

          ""

        }

      </div>


      <div class="comments">

        ${commentsHTML}

      </div>


      ${
        currentUser

        ?

        `
        <div class="comment-box">

          <input
            type="text"
            placeholder="కామెంట్ రాయండి..."
            class="comment-input"
          >

          <button
            class="comment-button"
          >
            పంపు
          </button>

        </div>
        `

        :

        `
        <p>
          కామెంట్ చేయడానికి Login చేయండి.
        </p>
        `

      }

    </div>

  `;


  postsContainer.appendChild(
    postElement
  );


  /* LIKE */

  const likeButton =
    postElement.querySelector(
      ".like-button"
    );


  likeButton.addEventListener(
    "click",
    () => toggleLike(post.id)
  );


  /* DELETE POST */

  const deletePostButton =
    postElement.querySelector(
      ".delete-post"
    );


  if (deletePostButton) {

    deletePostButton.addEventListener(
      "click",
      () => deletePost(post.id)
    );

  }


  /* COMMENT */

  const commentButton =
    postElement.querySelector(
      ".comment-button"
    );


  if (commentButton) {

    commentButton.addEventListener(
      "click",
      async () => {

        const input =
          postElement.querySelector(
            ".comment-input"
          );


        const text =
          input.value.trim();


        if (!text) return;


        await addComment(
          post.id,
          text
        );

      }
    );

  }


  /* DELETE COMMENT */

  postElement
    .querySelectorAll(
      ".delete-comment"
    )
    .forEach(button => {

      button.addEventListener(
        "click",
        () =>
          deleteComment(
            button.dataset.id
          )
      );

    });

}


/* ==============================
   LIKE
================================ */

async function toggleLike(
  postId
) {

  if (!currentUser) {

    alert(
      "Like చేయడానికి Login చేయండి."
    );

    return;

  }


  const {
    data
  } =
    await supabase
      .from("post_likes")
      .select("post_id")
      .eq(
        "post_id",
        postId
      )
      .eq(
        "user_id",
        currentUser.id
      )
      .maybeSingle();


  if (data) {

    await supabase
      .from("post_likes")
      .delete()
      .eq(
        "post_id",
        postId
      )
      .eq(
        "user_id",
        currentUser.id
      );

  } else {

    await supabase
      .from("post_likes")
      .insert({
        post_id: postId,
        user_id: currentUser.id
      });

  }


  await loadPosts();

}


/* ==============================
   ADD COMMENT
================================ */

async function addComment(
  postId,
  content
) {

  if (!currentUser) return;


  const {
    error
  } =
    await supabase
      .from("comments")
      .insert({
        post_id: postId,
        user_id: currentUser.id,
        content: content
      });


  if (error) {

    alert(
      "Comment failed: " +
      error.message
    );

    return;

  }


  await loadPosts();

}


/* ==============================
   DELETE COMMENT
================================ */

async function deleteComment(
  commentId
) {

  const confirmDelete =
    confirm(
      "ఈ కామెంట్‌ను తొలగించాలా?"
    );


  if (!confirmDelete) return;


  const {
    error
  } =
    await supabase
      .from("comments")
      .delete()
      .eq(
        "id",
        commentId
      );


  if (error) {

    alert(error.message);

    return;

  }


  await loadPosts();

}


/* ==============================
   ADMIN CREATE POST
================================ */

publishBtn.addEventListener(
  "click",
  async () => {

    if (
      !currentUser ||
      currentUser.id !== ADMIN_ID
    ) {

      alert(
        "మీకు Post చేసే permission లేదు."
      );

      return;

    }


    const content =
      postContent.value.trim();


    const image =
      imageUrl.value.trim();


    if (!content) {

      alert(
        "Post content రాయండి."
      );

      return;

    }


    const {
      error
    } =
      await supabase
        .from("posts")
        .insert({

          user_id: ADMIN_ID,

          content: content,

          image_url:
            image || null

        });


    if (error) {

      alert(
        "Post failed: " +
        error.message
      );

      return;

    }


    postContent.value = "";

    imageUrl.value = "";


    await loadPosts();

  }
);


/* ==============================
   ADMIN DELETE POST
================================ */

async function deletePost(
  postId
) {

  if (
    !currentUser ||
    currentUser.id !== ADMIN_ID
  ) return;


  const confirmDelete =
    confirm(
      "ఈ పోస్టును తొలగించాలా?"
    );


  if (!confirmDelete) return;


 
