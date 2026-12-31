import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Define public routes that don't require authentication
const isPublicRoute = createRouteMatcher([
  '/',
  '/rules',
  '/download',
  // Android reads this to know that the app and the site belong together.
  '/.well-known/assetlinks.json',
  '/sign-in(.*)',
  '/sign-up(.*)'
]);

export const proxy = clerkMiddleware(async (auth, request) => {
  // Protect all routes except public ones
  if (!isPublicRoute(request)) {
    await auth.protect();
  }
}, {
  // Tells the browser what this site may load, and that no other site may put it in a frame.
  // Clerk adds its own address.
  contentSecurityPolicy: {
    directives: {
      "base-uri": ["self"],
      "object-src": ["none"],
      "frame-ancestors": ["none"],
    },
  },
});

export default proxy;

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|apk)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};
