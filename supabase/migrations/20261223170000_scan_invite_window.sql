-- Only new Guest and Trusted invitations use this deadline. Keep pending
-- links, previously issued grants and owner approval unchanged.
alter table forkcast_private.scan_invites
  alter column expires set default (now() + interval '24 hours');
