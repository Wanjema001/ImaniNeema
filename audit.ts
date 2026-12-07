import { supabase } from './supabase';

export async function logAction(actionType: string, description: string) {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      console.log("AUDIT: No user logged in, skipping log.");
      return;
    }

    const { error } = await supabase.from('audit_logs').insert({
      actor_id: user.id,
      action_type: actionType,
      description: description
    });

    if (error) {
      console.log("AUDIT ERROR:", error.message);
    } else {
      console.log("AUDIT LOGGED:", actionType);
    }
  } catch (e) {
    console.log("AUDIT CATCH ERROR:", e);
  }
}