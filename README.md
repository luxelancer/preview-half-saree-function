# Half Saree invitation demo

Standalone demo branch with fictional sample content. Keep it separate from client deployments and never merge a live branch into this one.

Run npm ci and npm run dev. Run npm run build followed by npm run preview for a local production check. Use a separate Vercel project with the Vite preset and dist output. Deploy from a clean demo-only export. Do not link to the live project or inherit its environment variables.

Update public/data.json in both languages. Store approved sample photos only in public/demo. Everything under public is shipped. Maps searches a general area. Calendar entries are marked as samples. Vercel supplies the sharing host automatically when system variables are exposed. For other hosts set SITE_URL to the demo address at build time. Noindex requests search exclusion and does not restrict access.
