export default function NotFound() {
  return (
    <main>
      <h1 className="font-heading text-4xl">Not found</h1>
      <p className="mt-4 text-muted">
        No challenge lives at this address. <a href="/" className="text-accent hover:underline">See all challenges</a>.
      </p>
    </main>
  );
}
