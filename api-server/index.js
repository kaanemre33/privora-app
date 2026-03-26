const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

let currentUser = {
  id: 1,
  username: "admin",
  displayName: "Admin",
  handle: null,
  bio: null,
  avatarUrl: null,
  profileComplete: false,
  isAdmin: true,
  coins: 0,
};

app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;

  if (username === "admin" && password === "123456") {
    console.log("LOGIN OK");
    return res.json({
      token: "demo-token",
      user: currentUser,
    });
  }

  return res.status(401).json({ error: "Hatalı giriş" });
});

app.post("/api/auth/register", (req, res) => {
  const { username, password, email } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: "Kullanıcı adı ve şifre gerekli" });
  }

  currentUser = {
    id: 1,
    username,
    displayName: username,
    handle: null,
    bio: null,
    avatarUrl: null,
    profileComplete: false,
    isAdmin: false,
    coins: 0,
    email: email || null,
  };

  console.log("REGISTER OK");

  return res.json({
    token: "demo-token",
    user: currentUser,
  });
});

app.post("/api/auth/logout", (_req, res) => {
  return res.json({ ok: true });
});

app.get("/api/auth/me", (_req, res) => {
  return res.json({ user: currentUser });
});

app.post("/api/auth/setup-profile", (req, res) => {
  const { handle, displayName, bio } = req.body;

  console.log("SETUP PROFILE BODY:", req.body);

  if (!handle || !displayName) {
    return res.status(400).json({ error: "Kullanıcı adı ve görünen ad zorunlu" });
  }

  currentUser = {
    ...currentUser,
    handle,
    displayName,
    bio: bio || null,
    profileComplete: true,
  };

  console.log("SETUP PROFILE OK:", currentUser);

  return res.json({
    user: currentUser,
  });
});

app.listen(3000, () => {
  console.log("API çalışıyor: http://localhost:3000");
});