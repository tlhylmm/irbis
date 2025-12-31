# IRBIS

**Zero-Knowledge End-to-End Encrypted Messaging**

```
@@@@#####@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@#####@@@@
@@%*++++++**@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@#*++++*+*%@@
@#+*%@@%@%*+*#@@@%%#+*************+#%%%@@#*+*%%%%@@#+#@
@#*%@@%++#%%#*+++*#%%%#%@@#*#%@%#%%%%*++++#%%%++#@@@##@
@#*@@@@%*++#@@##@@%*#%@%#@@@@@#%@%#*#@@#*%@#+=*%@@@@##@
@#+#@@@%+===#@@%#@#*#%@@@@@#%@@@@%#*#@%%@@#+==+#@@@#**@
@%**%@@%*=+%@@@@@@%%**%@@+%*%*%@%**%@@@@@@@%+=*%@@%**#@
@@%++%@%+#@@*%@@@%+%@%*%@+%*%*%%*%@%+%@@@%#@@#+#@%++#@@
@@%+=%@@@@%*@@%%%%@@*#@*%@%*%@%*%%*%@#%@#@@*#@@%@%++#@@
@@@#*#%@@#%@#+*=+%%+=#@%#@%*%@##@%+=%@#+*+#@@#%@%#*#%@@
@@@@#**@@@@#*%@%#%%=+%@#*%@*%%**@@*=#%#%@%*#@@@@#+#@@@@
@@@%+###*%@#+***++*#*@@%%@%*%@%%@@##*+****+#@@**##+%@@@
@@%++%@#%@%+*#=##===+%@%#@%*%@#%@@+==+#%+*#+%@%#@@++#@@
@@%++%@#%@+@%%*+####=+%@#@@#@@#@%+=####+*%@@*%%#@%++#@@
@@%+#@@*#%+@%##%#*++==#@#@@@@@#@%+=+***%#*%@+%%#@@#+#@@
@@%*+%@##%+%##%%%@@@%+#%#@@@@@#%#+#@@@@%%##%+%%#@@++#@@
@@%++%%*%@%*#@@@@@@%%#*%@@@@@@@%#*%#@@@@@@#*#@%*#%++#@@
@@%*++*@@@@@@**@@@%%@*%@@@@@@@@@%*%%#@@@**@@@@@@#+++#@@
@@%*+#%@##@%#%%#@##@@#%@@@@@@@@@%*@@%#@%#%#%@##%@%++#@@
@@@@**#@#*#@@@@#*#@@@%@@@@@@@@@@@%@@@#*%%@@@#*#%#*+%@@@
@@@@@*+#@@@##@@%+%@@@#+*+**#**+++*@@@%*#@@##%@@#**%@@@@
@@@@@@%**#******+#*+*@#+**===+#+*%#**#*+*****#**%@@@@@@
@%#*+#@@@*%@@@@#==+%@@@@%+===+%@@@@%*==*%@@@%*%@@#**%%@
@@@@@@@@@%%#++*#+*%%%%%@@@%+#@@@%#%%%*+#*++*%%@@@@@@@@@
@@@@@@#*#%@@@%#**+++##%@%#+=+*#%%##*=++*#%@@@@#*#%@@@@@
@@@@%@@@@@@#*#@@@%#+++++*#####*+++++*%@@@#*#@@@@@@%@@@@
@@@@@@@@@%%%@@@@@@@%+#%@@@@@@@@@%#+%@@@@@@@@%#@@@@@@@@@
@@@@@@@%#@@@@@@@@@@@++#@@@@@@@@%#++@@@@@@@@@@@%%@@@@@@@
@@@@@@@@@@@@@@@@@@@@@%#**********%@@@@@@@@@@@@@@@@@@@@@
@@@@@@@@@@@@@@@@@@@@@@@%*******#@@@@@@@@@@@@@@@@@@@@@@@
```

Irbis (Snow Leopard in old Turkic languages) is a secure messaging web application built on a "Blind Server" architecture. The server acts purely as a message relay—it never sees, stores, or processes your actual messages. What the server cannot see, it cannot betray.

---

## Features

### Security

- **End-to-End Encryption** — Messages encrypted with NaCl/Libsodium (X25519-XSalsa20-Poly1305)
- **Zero-Knowledge Server** — Server only sees encrypted blobs, never plaintext
- **Burn After Reading** — Messages auto-delete from server immediately after delivery
- **Local Key Storage** — Private keys stored exclusively in IndexedDB, never transmitted
- **Panic Button** — Press `Alt+X` to instantly wipe all local data

### Identity

- **Username-Based** — No email or phone number required
- **12-Word Recovery Phrase** — BIP39 mnemonic for deterministic key generation
- **Self-Sovereign** — Your keys, your identity. No centralized key escrow

### Messaging

- **Real-Time Delivery** — Powered by Supabase Realtime
- **Ephemeral Messages** — Stored only in browser memory, lost on refresh
- **Offline Support** — Pending messages fetched on reconnect
- **Unread Indicators** — Visual notifications for new messages

### User Experience

- **Multilingual** — English and Turkish (easily extensible)
- **Responsive Design** — Works on desktop and mobile
- **Dark Theme** — Cyberpunk-inspired interface

---

## Architecture

```
+-------------+                    +-------------+
|   SENDER    |                    |  RECIPIENT  |
|             |                    |             |
| Private Key |                    | Private Key |
| (IndexedDB) |                    | (IndexedDB) |
+------+------+                    +------+------+
       |                                  |
       | Encrypt                          | Decrypt
       v                                  v
+---------------------------------------------+
|              SUPABASE SERVER                |
|  +---------------------------------------+  |
|  | encrypted_content: "xK9f2m..." (blob) | |
|  | nonce: "a7Bx3..." (random)            | |
|  | sender_username: "alice"              | |
|  | recipient_username: "bob"             | |
|  +---------------------------------------+  |
|                                             |
|  Server CANNOT decrypt message content      |
|  Messages deleted after recipient reads     |
+---------------------------------------------+
```

---

## Tech Stack

| Category | Technology |
|----------|------------|
| Frontend | React 18, Vite |
| State | Zustand |
| Styling | TailwindCSS |
| Backend | Supabase (Auth, PostgreSQL, Realtime) |
| Crypto | libsodium-wrappers, bip39 |
| Storage | idb-keyval (IndexedDB) |
| i18n | i18next |
| Routing | React Router v6 |

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Supabase project

### Installation

1. Clone the repository:

```bash
git clone https://github.com/yourusername/irbis.git
cd irbis
```

2. Install dependencies:

```bash
npm install
```

3. Create environment file:

```bash
cp .env.example .env
```

4. Configure your Supabase credentials in `.env`:

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

5. Set up Supabase database tables:

```sql
-- Profiles table
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  username TEXT UNIQUE NOT NULL,
  public_key TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Messages table
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_username TEXT NOT NULL,
  recipient_username TEXT NOT NULL,
  encrypted_content TEXT NOT NULL,
  nonce TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Public profiles are viewable by everyone"
  ON profiles FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- RLS Policies for messages
CREATE POLICY "Users can view messages sent to them"
  ON messages FOR SELECT USING (recipient_username = (
    SELECT username FROM profiles WHERE id = auth.uid()
  ));

CREATE POLICY "Users can send messages as themselves"
  ON messages FOR INSERT WITH CHECK (sender_username = (
    SELECT username FROM profiles WHERE id = auth.uid()
  ));

CREATE POLICY "Users can delete their received messages"
  ON messages FOR DELETE USING (recipient_username = (
    SELECT username FROM profiles WHERE id = auth.uid()
  ));
```

6. Enable Realtime for the messages table in Supabase Dashboard.
```sql
-- Add messages table to the realtime publication
alter publication supabase_realtime add table messages;
```
Then you need to head over to Supabase Project > Authentication > Sign In/Providers > Turn Off Email Confirmation

7. Start the development server:

```bash
npm run dev
```

---

## Usage

### Registration

1. Enter a username (forced lowercase alphanumeric) and password
2. System generates a 12-word recovery phrase
3. **Save this phrase securely** — it's the only way to recover your account
4. Confirm you've saved the phrase to complete registration

### Sending Messages

1. Add a contact by entering their username
2. Select the contact from the sidebar
3. Type your message and send
4. Messages are encrypted before leaving your device

### Recovery

If you log in from a new device or clear your browser data:

1. Enter your username and password
2. When prompted, enter your 12-word recovery phrase
3. Your identity will be restored from the phrase

### Emergency Wipe

Press `Alt+X` at any time to immediately:
- Clear all local encryption keys
- Sign out of Supabase
- Wipe IndexedDB storage
- Force page reload

---

## Security Considerations

### What Irbis Protects Against

- Server-side data breaches (messages are encrypted end-to-end)
- Man-in-the-middle attacks (messages authenticated with sender's key)
- Message persistence (burn-after-reading design)

### What Irbis Does NOT Protect Against

- Compromised client devices
- Keyloggers or screen capture malware
- Physical access to unlocked browser
- Targeted surveillance of endpoints

### Cryptographic Details

| Component | Algorithm |
|-----------|-----------|
| Key Derivation | BIP39 mnemonic to Ed25519 seed |
| Signing Keys | Ed25519 |
| Encryption Keys | X25519 (converted from Ed25519) |
| Message Encryption | XSalsa20-Poly1305 (crypto_box) |
| Nonce Generation | Random 24 bytes per message |

---

## Rate Limiting

To prevent abuse on free tier supabase, users are limited to 5 messages per 24-hour period. This limit is tracked client-side via cookies and resets automatically. (Yeah, I know it can be reset easily, but I don't care)

---

## Project Structure

```
src/
├── components/
│   ├── chat/
│   │   ├── ChatWindow.jsx
│   │   └── Sidebar.jsx
│   ├── modals/
│   │   ├── MnemonicDisplayModal.jsx
│   │   ├── RecoveryModal.jsx
│   │   └── WelcomeModal.jsx
│   └── ui/
│       ├── LanguageToggle.jsx
│       └── LoadingOverlay.jsx
├── locales/
│   ├── en.json
│   └── tr.json
├── pages/
│   ├── Chat.jsx
│   └── Login.jsx
├── services/
│   ├── cryptoService.js
│   ├── storageService.js
│   └── supabaseClient.js
├── stores/
│   ├── useAuthStore.js
│   └── useMessageStore.js
├── App.jsx
├── i18n.js
├── index.css
└── main.jsx
```

---

## Contributing

Contributions are welcome. Please ensure any changes maintain the security properties of the application. When in doubt, open an issue first to discuss.

---

## Disclaimer

This software is provided for educational and research purposes. While it implements strong cryptographic primitives, it has not been formally audited. Use at your own risk for sensitive communications.
