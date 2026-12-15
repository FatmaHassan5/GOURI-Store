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


/* ========== 3. Reviews (2 cards per page) ========== */

var reviews = [
  { name: "Mariam", city: "Alexandria", product: "CeraVe Hydrating Cleanser", text: "I like finding products from different trusted brands in one place. The product details made it easy to compare options before ordering." },
  { name: "Nour", city: "Cairo", product: "Dove Body Love Lotion", text: "I found the Dove lotion I was looking for without having to visit more than one store. The order arrived carefully packed." },
  { name: "Hana", city: "Giza", product: "The Ordinary Niacinamide", text: "I love that I can browse different brands in one place and keep my favorite products together in my wishlist." },
  { name: "Salma", city: "Mansoura", product: "L’Oréal Paris Elvive Oil", text: "It was easy to find the hair oil I wanted, and the product details were clear before I added it to my cart." },
  { name: "Farida", city: "Tanta", product: "Lattafa Yara Eau de Parfum", text: "I found a fragrance I had been searching for and could explore other options from different brands at the same time." },
  { name: "Rawan", city: "Alexandria", product: "CeraVe Hydrating Cleanser", text: "The categories made browsing straightforward, and I could add products from more than one brand to the same cart." },
  { name: "Yasmine", city: "Cairo", product: "Lattafa Yara Eau de Parfum", text: "I liked being able to explore a few fragrance options and find the one I wanted in one store." },
  { name: "Laila", city: "Sharm El Sheikh", product: "Maybelline Sky High Mascara", text: "I found a product from a brand I already use, then discovered a few other beauty essentials to save for later." }
];

var reviewRow = document.getElementById("reviewRow");
var reviewDots = document.getElementById("reviewDots");
var totalPages = reviews.length / 2;
var page = 0;

function showReviews() {
  reviewRow.innerHTML = "";

  for (var i = page * 2; i < page * 2 + 2; i++) {
    var r = reviews[i];
    reviewRow.innerHTML +=
      '<div class="review">' +
        '<div class="avatar">' + r.name[0] + '</div>' +
        '<h4>' + r.name + '</h4>' +
        '<div class="where">' + r.city + ' · Bought ' + r.product + '</div>' +
        '<div class="stars">★★★★★<small>2 weeks ago</small></div>' +
        '<p class="words">' + r.text + '</p>' +
        '<div class="quote">“</div>' +
      '</div>';
  }

  var dots = reviewDots.children;
  for (var d = 0; d < dots.length; d++) {
    dots[d].classList.remove("active");
  }
  dots[page].classList.add("active");
}

// one dot for each page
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

document.getElementById("nextReview").onclick = function () {
  page = page + 1;
  if (page == totalPages) { page = 0; }
  showReviews();
};

document.getElementById("prevReview").onclick = function () {
  page = page - 1;
  if (page < 0) { page = totalPages - 1; }
  showReviews();
};

showReviews();


/* ========== 4. Featured products (list is in products.js) ========== */

// the three pictures: left, middle and right
var leftPic = document.querySelector(".slide.left");
var middlePic = document.querySelector(".slide.center");
var rightPic = document.querySelector(".slide.right");

// number of the product shown in the middle
var middle = 0;

function showSlide(picture, product) {
  picture.onerror = function () {
    picture.classList.add("image-unavailable");
    picture.removeAttribute("src");
    picture.alt = product.brand + " — " + product.name;
  };
  picture.classList.remove("image-unavailable");
  picture.src = product.image;
  picture.alt = product.brand + " " + product.name;
}

function showProducts() {
  var total = products.length;
  showSlide(leftPic, products[(middle - 1 + total) % total]);
  showSlide(middlePic, products[middle]);
  showSlide(rightPic, products[(middle + 1) % total]);

  var p = products[middle];
  document.getElementById("slideTitle").textContent = p.name;
  document.getElementById("pickAvatar").src = p.avatar;
  document.getElementById("pickBy").textContent = p.brand + " · " + p.pickedBy + "’s pick";
  document.getElementById("pickMeta").textContent = p.variant;
  document.getElementById("pickPrice").textContent = "EGP " + p.price.toLocaleString();
  showHeart();
}

// click the left or right picture to move to the next product
leftPic.onclick = function () {
  middle = (middle - 1 + products.length) % products.length;
  showProducts();
};
rightPic.onclick = function () {
  middle = (middle + 1) % products.length;
  showProducts();
};


/* ========== 5. Cart and wishlist (saved in localStorage) ========== */

function getList(key) {
  var text = localStorage.getItem(key);
  if (text == null) return [];
  try { return JSON.parse(text) || []; } catch (error) { return []; }
}

// Product photos may be hosted URLs or local project assets. Cart pages live one folder deeper.
function imageForInnerPage(image) {
  if (/^(https?:|data:|\.\.\/)/i.test(image)) return image;
  return "../" + image;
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
  if (isInWishlist(products[middle].id)) {
    heart.classList.add("on");
  } else {
    heart.classList.remove("on");
  }
}

document.getElementById("pickAdd").onclick = function () {
  var p = products[middle];
  var cart = getList("gouri_cart");
  var found = false;

  for (var i = 0; i < cart.length; i++) {
    if (cart[i].id == p.id) {
      cart[i].quantity = cart[i].quantity + 1;
      found = true;
    }
  }
  if (found == false) {
    cart.push({ id: p.id, name: p.name, variant: p.variant, image: imageForInnerPage(p.image),
                price: p.price, quantity: 1, category: p.category, brand: p.brand });
  }

  localStorage.setItem("gouri_cart", JSON.stringify(cart));
  showMessage(p.name + " added to your cart");
};

document.getElementById("pickWish").onclick = function () {
  var p = products[middle];
  var list = getList("gouri_wishlist");

  if (isInWishlist(p.id)) {
    var rest = [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id != p.id) {
        rest.push(list[i]);
      }
    }
    list = rest;
    showMessage("Removed from your wishlist");
  } else {
    list.push({ id: p.id, name: p.name, variant: p.variant, image: imageForInnerPage(p.image), price: p.price, brand: p.brand });
    showMessage("Saved to your wishlist");
  }

  localStorage.setItem("gouri_wishlist", JSON.stringify(list));
  showHeart();
};

showProducts();
