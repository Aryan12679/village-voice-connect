# Welcome to your Lovable project

## Project info

**URL**: https://lovable.dev/projects/f040e7cf-c1f0-4854-b7ec-34ed468f6ccb

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/f040e7cf-c1f0-4854-b7ec-34ed468f6ccb) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

### AI voice transcription prerequisites

- Create a Supabase Storage bucket named `complaint-audio` (Public) so recorded audio files can be uploaded from the Submit Complaint screen.
- Deploy the Supabase Edge Function located at `supabase/functions/transcribe` and set the `OPENAI_API_KEY` secret for that function (or in the project) to enable server-side transcription + categorisation.
- The frontend expects the Edge Function to be accessible via `supabase.functions.invoke("transcribe")` with the anon key provided in `.env`.

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/f040e7cf-c1f0-4854-b7ec-34ed468f6ccb) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)
