import { describe, it, expect } from 'vitest';
import { buildStore, bundledFiles, domainPackOf, packs, parseFrontmatter, skillText } from '../src/lib/skills';
import { unknownPacks } from '../src/lib/tools';

// The pack contract. A pack is a folder, domain-skills/<pack>/, with a
// PACK.md and one folder per skill; nothing else lists it. These tests run
// on every pack the app bundles, so a new pack is held to the bar the
// existing ones meet the moment its folder lands, with no test to edit.

const store = buildStore(bundledFiles, 'test');
/** The most a pack skill's own text may run; its depth goes in reference
 * files read at the step that needs them. */
const SKILL_MAX_CHARS = 8000;
const READ = /read_skill_file\('([^']+)', '([^']+)'\)/g;

describe('every pack', () => {
  it('has a PACK.md saying what it is and which goals carry it', () => {
    expect(Object.keys(packs).length).toBeGreaterThan(0);
    // A folder of skills with no PACK.md isn't a pack yet.
    expect(new Set(Object.values(domainPackOf)), 'each pack folder has a PACK.md').toEqual(new Set(Object.keys(packs)));
    for (const [pack, { description, carries }] of Object.entries(packs)) {
      expect(description.length, `${pack} description`).toBeGreaterThan(40);
      expect(carries.length, `${pack} carries`).toBeGreaterThan(40);
    }
  });

  it('reaches intake, which tags a goal from each pack\'s own test', () => {
    const intake = skillText(store, 'intake')!.text;
    expect(intake).not.toContain('{{packs}}');
    for (const [pack, { carries }] of Object.entries(packs)) expect(intake).toContain(`- **${pack}**: ${carries}`);
  });

  it('is the only list: a domains write naming any other pack is refused', () => {
    expect(unknownPacks('domains', Object.keys(packs))).toBeNull();
    expect(unknownPacks('domains', ['cooking'])?.errors[0].message).toMatch(/no pack named "cooking"; the packs are /);
    expect(unknownPacks('goal', ['cooking'])).toBeNull();
  });
});

describe('every pack skill', () => {
  const skills = Object.entries(domainPackOf);
  it.each(skills)('%s meets the pack contract', (name, pack) => {
    const entry = store.index.find((s) => s.name === name)!;
    const md = store.files[`skills/${name}/SKILL.md`];
    const { body } = parseFrontmatter(md);
    expect(entry.flow.errors, 'flow fields').toEqual([]);
    expect(entry.flow.pack).toBe(pack);
    expect(entry.flow.requires).toBe('goal');
    expect(entry.flow.next.length, 'a next step').toBeGreaterThan(0);
    expect(entry.description.length, 'description').toBeGreaterThan(40);
    expect(body).toMatch(/^## Voice/m);
    expect(body).toMatch(/^## Execution Sequence/m);
    expect(md.length, `under ${SKILL_MAX_CHARS} chars; move depth to reference files`).toBeLessThanOrEqual(SKILL_MAX_CHARS);

    // Its reference files: each one it reads exists, and each one it has is read.
    const reads = [...md.matchAll(READ)];
    for (const [, skill, file] of reads) {
      expect(skill, `read_skill_file names ${skill}, not ${name}`).toBe(name);
      expect(store.files[`skills/${name}/${file}`], `${name}/${file} exists`).toBeTruthy();
    }
    const refs = Object.keys(store.files).filter((p) => p.startsWith(`skills/${name}/`) && !p.endsWith('/SKILL.md')).map((p) => p.split('/').pop());
    for (const f of refs) expect(reads.map((r) => r[2]), `${name}/${f} is read somewhere`).toContain(f);

    // A named source, or the practice itself in reference files.
    expect(/^## Source/m.test(body) || reads.length > 0, 'a ## Source section or reference files').toBe(true);
  });
});
