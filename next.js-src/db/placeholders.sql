-- Stand-ins for local development. Replace them with real thoughts through POST /api/thoughts.
insert into portfolio.thoughts (id, kind, from_id, body) values
('00000000-0000-4000-8000-000000000001', 'deep', null, 'Placeholder for a deep thought, the slow kind that stays'),
('00000000-0000-4000-8000-000000000002', 'idea', null, 'An app idea goes here'),
('00000000-0000-4000-8000-000000000003', 'thought', '00000000-0000-4000-8000-000000000002', 'A passing thought goes here. It can be a sentence or two, and it can wander off halfway through.'),
('00000000-0000-4000-8000-000000000004', 'idea', '00000000-0000-4000-8000-000000000003', 'Then another idea'),
('00000000-0000-4000-8000-000000000005', 'thought', null, 'Something half remembered goes here.'),
('00000000-0000-4000-8000-000000000006', 'deep', '00000000-0000-4000-8000-000000000005', 'A second deep one goes here'),
('00000000-0000-4000-8000-000000000007', 'idea', '00000000-0000-4000-8000-000000000001', 'Tiny idea'),
('00000000-0000-4000-8000-000000000008', 'thought', '00000000-0000-4000-8000-000000000007', 'A question with no answer yet?'),
('00000000-0000-4000-8000-000000000009', 'idea', '00000000-0000-4000-8000-000000000008', 'What if this was a placeholder too'),
('00000000-0000-4000-8000-000000000010', 'thought', '00000000-0000-4000-8000-000000000006', 'A longer passing thought goes here, to see how the page copes when one keeps going, adds a second point, remembers a third one and only then gets to where it was heading.');
insert into portfolio.comments (thought_id, name, body, status, reply, replied_at, sender) values
('00000000-0000-4000-8000-000000000001', null, 'A placeholder comment from someone who left no name.', 'shown', 'A placeholder reply.', now(), 'placeholder'),
('00000000-0000-4000-8000-000000000001', 'Placeholder', 'And one with a name, still waiting for a reply.', 'shown', null, null, 'placeholder');
