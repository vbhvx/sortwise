import { redirect } from 'next/navigation';

// Signed-out visitors get the static landing page via middleware; anyone who reaches this goes to the app.
export default function Home() {
  redirect('/dashboard');
}
