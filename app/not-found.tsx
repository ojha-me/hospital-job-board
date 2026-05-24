import Link from "next/link";

export default function NotFound() {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-foreground">
        <div className="h-1 fixed top-0 left-0 right-0 bg-gradient-to-r from-red-700 via-blue-900 to-red-700" />
        <div className="text-center">
          <p className="text-6xl font-extrabold text-blue-900">404</p>
          <h1 className="mt-4 text-2xl font-bold">Page Not Found</h1>
          <p className="mt-1 text-lg text-blue-800">पृष्ठ फेला परेन</p>
          <p className="mt-3 text-sm text-muted-foreground">
            The page you are looking for does not exist.
            <br />
            तपाईंले खोज्नुभएको पृष्ठ अवस्थित छैन।
          </p>
          <Link
            href="/en"
            className="mt-6 inline-block rounded-md bg-blue-900 px-6 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Go to Homepage / गृहपृष्ठमा जानुहोस्
          </Link>
        </div>
      </body>
    </html>
  );
}
