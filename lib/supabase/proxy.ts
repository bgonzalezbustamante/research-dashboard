import { createServerClient } from '@supabase/ssr'

import {
  NextResponse,
  type NextRequest,
} from 'next/server'

// Accounts without Dashboard membership (Website Editors, and invitees who
// have not finished onboarding) may only reach these protected paths.
function isRestrictedAccountPath(
  pathname: string
) {
  return (
    pathname === '/website' ||
    pathname.startsWith('/website/') ||
    pathname === '/account' ||
    pathname.startsWith('/account/') ||
    pathname === '/onboarding' ||
    pathname.startsWith('/onboarding/') ||
    pathname === '/access-denied'
  )
}

function isPublicPath(
  pathname: string
) {
  // Match whole segments so a future route such as /authors is not public.
  return (
    pathname === '/login' ||
    pathname.startsWith('/login/') ||
    pathname === '/auth' ||
    pathname.startsWith('/auth/') ||
    pathname === '/release-notes' ||
    pathname === '/api' ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml'
  )
}

// A redirect is a new response, so it must carry the session cookies and
// no-store headers that a refresh set on the original one. Otherwise the
// browser keeps a refresh token that has already been used.
function redirectWithSession(
  url: URL,
  sessionResponse: NextResponse
) {
  const response =
    NextResponse.redirect(url)

  sessionResponse.headers.forEach(
    (value, key) => {
      if (
        !key.startsWith(
          'x-middleware-'
        ) &&
        key !== 'set-cookie'
      ) {
        response.headers.set(
          key,
          value
        )
      }
    }
  )

  for (const cookie of
    sessionResponse.cookies.getAll()) {
    response.cookies.set(cookie)
  }

  return response
}

export async function updateSession(
  request: NextRequest
) {
  let supabaseResponse =
    NextResponse.next({
      request,
    })

  const supabase =
    createServerClient(
      process.env
        .NEXT_PUBLIC_SUPABASE_URL!,
      process.env
        .NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },

          setAll(
            cookiesToSet,
            headers
          ) {
            cookiesToSet.forEach(
              ({
                name,
                value,
              }) =>
                request.cookies.set(
                  name,
                  value
                )
            )

            supabaseResponse =
              NextResponse.next({
                request,
              })

            cookiesToSet.forEach(
              ({
                name,
                value,
                options,
              }) =>
                supabaseResponse.cookies.set(
                  name,
                  value,
                  options
                )
            )

            Object.entries(
              headers
            ).forEach(
              ([
                key,
                value,
              ]) =>
                supabaseResponse.headers.set(
                  key,
                  value
                )
            )
          },
        },
      }
    )

  const { data } =
    await supabase.auth.getClaims()

  const user =
    data?.claims

  if (
    !user &&
    !isPublicPath(
      request.nextUrl.pathname
    )
  ) {
    const siteUrl =
      process.env
        .NEXT_PUBLIC_SITE_URL ??
      request.nextUrl.origin

    return redirectWithSession(
      new URL(
        '/login',
        siteUrl
      ),
      supabaseResponse
    )
  }

  const userId =
    user?.sub

  if (
    typeof userId === 'string' &&
    !isPublicPath(
      request.nextUrl.pathname
    ) &&
    !isRestrictedAccountPath(
      request.nextUrl.pathname
    )
  ) {
    const {
      data: dashboardMembership,
      error: membershipError,
    } = await supabase
      .from('dashboard_members')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle()

    if (
      !membershipError &&
      !dashboardMembership
    ) {
      const siteUrl =
        process.env
          .NEXT_PUBLIC_SITE_URL ??
        request.nextUrl.origin

      return redirectWithSession(
        new URL(
          '/website',
          siteUrl
        ),
        supabaseResponse
      )
    }
  }

  return supabaseResponse
}
