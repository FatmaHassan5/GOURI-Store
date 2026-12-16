// GOURI landing page - plain JavaScript

/* ========== 1. Light / dark mode ========== */

var themeButton = document.getElementById("themeToggle");
var themeLabel = themeButton.querySelector(".t-label");

function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  if (theme === "dark") {
    themeLabel.textContent = "Light";
  } else {
    themeLabel.textContent = "Dark";
  }
}

// "gouri_theme" is the same key the other pages use
var savedTheme = localStorage.getItem("gouri_theme");
if (savedTheme !== "dark") {
  savedTheme = "light";
}
setTheme(savedTheme);

themeButton.onclick = function () {
  var current = document.documentElement.getAttribute("data-theme");
  var next = "dark";
  if (current === "dark") {
    next = "light";
  }
  setTheme(next);
  localStorage.setItem("gouri_theme", next);
};


/* ========== 2. FAQ (one answer open at a time) ========== */

var faqItems = document.querySelectorAll(".faq-item");

for (var i = 0; i < faqItems.length; i++) {
  faqItems[i].querySelector(".faq-question").onclick = function () {
    var item = this.parentElement;
    var wasOpen = item.classList.contains("open");

    for (var j = 0; j < faqItems.length; j++) {
      faqItems[j].classList.remove("open");
    }
    if (wasOpen == false) {
      item.classList.add("open");
    }
  };
}


/* ========== API ========== */

var API = "/api";
// Live Server / file: the backend is on port 5000
if (location.protocol === "file:" || location.port === "5500") {
  API = "http://localhost:5000/api";
}

function getData(path) {
  return fetch(API + path)
    .then(function (response) {
      if (!response.ok) throw new Error("Server answered " + response.status);
      return response.json();
    })
    .then(function (body) {
      return body.data;
    });
}

function showStatus(box, message, retry) {
  box.innerHTML = "";
  var text = document.createElement("span");
  text.textContent = message;
  box.appendChild(text);

  if (retry) {
    var button = document.createElement("button");
    button.type = "button";
    button.textContent = "Try again";
    button.onclick = retry;
    box.appendChild(button);
  }
  box.hidden = false;
}

function hideStatus(box) {
  box.innerHTML = "";
  box.hidden = true;
}


/* ========== 3. Reviews (2 cards per page) ========== */

var reviewRow = document.getElementById("reviewRow");
var reviewDots = document.getElementById("reviewDots");
var reviewStatus = document.getElementById("reviewStatus");

var reviews = [];
var perPage = 2;
var page = 0;

function timeAgo(dateText) {
  var seconds = (Date.now() - new Date(dateText).getTime()) / 1000;
  if (isNaN(seconds)) return "";
  var units = [
    ["year", 31536000], ["month", 2592000], ["week", 604800],
    ["day", 86400], ["hour", 3600], ["minute", 60]
  ];
  for (var i = 0; i < units.length; i++) {
    var count = Math.floor(seconds / units[i][1]);
    if (count >= 1) return count + " " + units[i][0] + (count > 1 ? "s" : "") + " ago";
  }
  return "Just now";
}

// builds one review card (add new review fields here)
function buildReview(r) {
  var card = document.createElement("div");
  card.className = "review";

  var avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = (r.reviewerName || "?").charAt(0).toUpperCase();

  var name = document.createElement("h4");
  name.textContent = r.reviewerName;

  var where = document.createElement("div");
  where.className = "where";
  var parts = [];
  if (r.city) parts.push(r.city);
  if (r.productId && r.productId.name) parts.push("Bought " + r.productId.name);
  where.textContent = parts.join(" · ");

  var stars = document.createElement("div");
  stars.className = "stars";
  var filled = Math.max(0, Math.min(5, Math.round(Number(r.rating) || 0)));
  stars.textContent = "★★★★★".slice(0, filled) + "☆☆☆☆☆".slice(0, 5 - filled);
  var date = document.createElement("small");
  date.textContent = timeAgo(r.createdAt);
  stars.appendChild(date);

  var words = document.createElement("p");
  words.className = "words";
  words.textContent = r.comment;

  var quote = document.createElement("div");
  quote.className = "quote";
  quote.textContent = "“";

  card.append(avatar, name, where, stars, words, quote);
  return card;
}

function showReviews() {
  reviewRow.innerHTML = "";
  var shown = reviews.slice(page * perPage, page * perPage + perPage);
  for (var i = 0; i < shown.length; i++) {
    reviewRow.appendChild(buildReview(shown[i]));
  }

  var dots = reviewDots.children;
  for (var d = 0; d < dots.length; d++) {
    dots[d].classList.remove("active");
  }
  if (dots[page]) dots[page].classList.add("active");
}

function buildDots() {
  reviewDots.innerHTML = "";
  var totalPages = Math.ceil(reviews.length / perPage);
  if (totalPages < 2) return;

  for (var p = 0; p < totalPages; p++) {
    var dot = document.createElement("button");
    dot.setAttribute("aria-label", "Page " + (p + 1));
    dot.dataset.page = p;
    dot.onclick = function () {
      page = Number(this.dataset.page);
      showReviews();
    };
    reviewDots.appendChild(dot);
  }
}

function turnPage(step) {
  var totalPages = Math.ceil(reviews.length / perPage);
  if (totalPages < 2) return;
  page = (page + step + totalPages) % totalPages;
  showReviews();
}

document.getElementById("nextReview").onclick = function () { turnPage(1); };
document.getElementById("prevReview").onclick = function () { turnPage(-1); };

function loadReviews() {
  showStatus(reviewStatus, "Loading reviews...");

  getData("/reviews")
    .then(function (list) {
      reviews = list;
      page = 0;

      if (reviews.length == 0) {
        showStatus(reviewStatus, "No reviews yet. Be the first to share your experience!");
        reviewRow.innerHTML = "";
        reviewDots.innerHTML = "";
        return;
      }
      hideStatus(reviewStatus);
      buildDots();
      showReviews();
    })
    .catch(function () {
      showStatus(reviewStatus, "We could not load the reviews right now.", loadReviews);
    });
}

loadReviews();


/* ========== 4. Featured products ========== */

var leftPic = document.querySelector(".slide.left");
var middlePic = document.querySelector(".slide.center");
var rightPic = document.querySelector(".slide.right");
var slidesStatus = document.getElementById("slidesStatus");

var products = [];
var middle = 0;

var NO_IMAGE = "data:image/svg+xml;utf8," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">' +
  '<rect width="400" height="300" fill="#e8d6cc"/>' +
  '<text x="200" y="155" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#8d6e63">Image coming soon</text>' +
  '</svg>'
);

// product images are saved from the frontend folder, this page is one folder deeper
function imageForInnerPage(image) {
  if (!image) return NO_IMAGE;
  if (/^(https?:|data:|\.\.\/|\/)/i.test(image)) return image;
  return "../" + image;
}

function showSlide(picture, product) {
  picture.onerror = function () {
    picture.onerror = null;
    picture.src = NO_IMAGE;
  };
  picture.src = imageForInnerPage(product.image);
  picture.alt = product.name;
}

function showProducts() {
  var total = products.length;
  showSlide(leftPic, products[(middle - 1 + total) % total]);
  showSlide(middlePic, products[middle]);
  showSlide(rightPic, products[(middle + 1) % total]);

  var p = products[middle];
  document.getElementById("slideTitle").textContent = p.name;
  document.getElementById("pickBy").textContent = p.category;

  var meta = "";
  if (p.rating > 0) {
    meta = "★ " + Number(p.rating).toFixed(1);
    if (p.reviewsCount > 0) meta = meta + " · " + p.reviewsCount + " reviews";
  }
  document.getElementById("pickMeta").textContent = meta;
  document.getElementById("pickPrice").textContent = "EGP " + Number(p.price).toLocaleString();
  showHeart();
}

leftPic.onclick = function () {
  if (products.length == 0) return;
  middle = (middle - 1 + products.length) % products.length;
  showProducts();
};
rightPic.onclick = function () {
  if (products.length == 0) return;
  middle = (middle + 1) % products.length;
  showProducts();
};

function loadProducts() {
  showStatus(slidesStatus, "Loading products...");

  getData("/products")
    .then(function (list) {
      products = list;
      middle = 0;

      if (products.length == 0) {
        showStatus(slidesStatus, "No products are available yet.");
        return;
      }
      hideStatus(slidesStatus);
      showProducts();
    })
    .catch(function () {
      showStatus(slidesStatus, "We could not load the products right now.", loadProducts);
    });
}

loadProducts();


/* ========== 5. Cart and wishlist (saved in localStorage) ========== */

function getList(key) {
  var text = localStorage.getItem(key);
  if (text == null) return [];
  try { return JSON.parse(text) || []; } catch (error) { return []; }
}

function showMessage(message) {
  var toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(function () {
    toast.classList.remove("show");
  }, 2000);
}

function isInWishlist(id) {
  var list = getList("gouri_wishlist");
  for (var i = 0; i < list.length; i++) {
    if (list[i].id == id) {
      return true;
    }
  }
  return false;
}

function showHeart() {
  var heart = document.getElementById("pickWish");
  if (isInWishlist(products[middle]._id)) {
    heart.classList.add("on");
  } else {
    heart.classList.remove("on");
  }
}

function updateBadges() {
  if (window.GouriShell) GouriShell.refresh();
}

document.getElementById("pickAdd").onclick = function () {
  if (products.length == 0) return;
  var p = products[middle];
  var cart = getList("gouri_cart");
  var found = false;

  for (var i = 0; i < cart.length; i++) {
    if (cart[i].id == p._id) {
      cart[i].quantity = cart[i].quantity + 1;
      found = true;
    }
  }
  if (found == false) {
    cart.push({ id: p._id, name: p.name, variant: p.category, image: imageForInnerPage(p.image),
                price: p.price, quantity: 1, category: p.category, brand: p.brand || "" });
  }

  localStorage.setItem("gouri_cart", JSON.stringify(cart));
  updateBadges();
  showMessage(p.name + " added to your cart");
};

document.getElementById("pickWish").onclick = function () {
  if (products.length == 0) return;
  var p = products[middle];
  var list = getList("gouri_wishlist");

  if (isInWishlist(p._id)) {
    var rest = [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id != p._id) {
        rest.push(list[i]);
      }
    }
    list = rest;
    showMessage("Removed from your wishlist");
  } else {
    list.push({ id: p._id, name: p.name, variant: p.category, image: imageForInnerPage(p.image), price: p.price, brand: p.brand || "" });
    showMessage("Saved to your wishlist");
  }

  localStorage.setItem("gouri_wishlist", JSON.stringify(list));
  updateBadges();
  showHeart();
};


/* ========== Category tiles: photos come from /api/categories ========== */

function loadCategoryTiles() {
  getData("/categories")
    .then(function (list) {
      var byCategory = {};
      for (var i = 0; i < list.length; i++) {
        byCategory[list[i].name] = list[i];
      }
      var tiles = document.querySelectorAll("#categories .tile");
      for (var j = 0; j < tiles.length; j++) {
        var name = tiles[j].querySelector("span").textContent.trim();
        var best = byCategory[name];
        if (!best || !best.image) continue;
        var pic = tiles[j].querySelector("img");
        pic.src = imageForInnerPage(best.image);
        pic.alt = best.name;
      }
    })
    .catch(function () {
      // keep the default tile pictures if the server does not answer
    });
}

loadCategoryTiles();
