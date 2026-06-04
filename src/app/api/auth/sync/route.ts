import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-server';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const adminClient = getSupabaseAdmin();

    // 1. Check if user exists in auth.users
    const { data: { users }, error: listError } = await adminClient.auth.admin.listUsers();
    if (listError) {
      return NextResponse.json({ error: `List users failed: ${listError.message}` }, { status: 500 });
    }

    const existingAuthUser = users.find((u) => u.email?.toLowerCase() === email.toLowerCase());

    let authUserId: string;

    if (existingAuthUser) {
      authUserId = existingAuthUser.id;
      // Update password to ensure it is synchronized
      const { error: updateError } = await adminClient.auth.admin.updateUserById(authUserId, {
        password: password,
        email_confirm: true
      });
      if (updateError) {
        return NextResponse.json({ error: `Update user failed: ${updateError.message}` }, { status: 500 });
      }
    } else {
      // Create user in auth schema
      const { data: createData, error: createError } = await adminClient.auth.admin.createUser({
        email: email,
        password: password,
        email_confirm: true
      });
      if (createError || !createData.user) {
        return NextResponse.json({ error: `Create user failed: ${createError?.message || 'Unknown error'}` }, { status: 500 });
      }
      authUserId = createData.user.id;
    }

    // 2. Sync to public.users table
    // We try to upsert by email
    const { data: publicUser, error: publicError } = await adminClient
      .from('users')
      .upsert(
        {
          auth_id: authUserId,
          email: email,
          name: email.split('@')[0].toUpperCase(),
          role: email.toLowerCase().includes('admin') ? 'admin' : 'visa_officer'
        },
        { onConflict: 'email' }
      )
      .select()
      .single();

    if (publicError) {
      return NextResponse.json({ error: `Sync public table failed: ${publicError.message}` }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Credentials synchronized successfully',
      user: {
        auth_id: authUserId,
        email: email,
        role: publicUser.role
      }
    });
  } catch (error: unknown) {
    const err = error as Error;
    console.error('Error syncing credentials:', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
