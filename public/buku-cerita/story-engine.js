/**
 * SiCehatStoryEngine v1.0
 * Deterministic branching narrative (DAG), layered asset composer,
 * cross-story intersections, and parent telemetry sync.
 */
(function (root) {
  'use strict';

  class SiCehatStoryEngine {
    constructor(
      bundle,
      assetsManifest,
      intersectionMatrix = null,
      storageKey = 'cehat-story-state-v3',
    ) {
      this.bundle = bundle;
      this.manifest = assetsManifest;
      this.matrix = intersectionMatrix;
      this.storageKey = storageKey;
      this.storyMap = new Map(bundle.stories.map((s) => [s.id, s]));
      this.overlayByItem = new Map(
        (assetsManifest.overlayBadges || []).map((o) => [o.linkedItem, o]),
      );
      this.state = this.loadState();
    }

    _defaultState() {
      const base = JSON.parse(JSON.stringify(this.bundle.initialPlayerState));
      base.appliedChoices = [];
      return base;
    }

    loadState() {
      try {
        const raw = localStorage.getItem(this.storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            stats: { ...this.bundle.initialPlayerState.stats, ...(parsed.stats || {}) },
            flags: Array.isArray(parsed.flags) ? parsed.flags : [],
            inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
            completedStories: parsed.completedStories || {},
            appliedChoices: Array.isArray(parsed.appliedChoices) ? parsed.appliedChoices : [],
          };
        }
      } catch (_) {}
      return this._defaultState();
    }

    resetState() {
      this.state = this._defaultState();
      this.saveState();
      return this.state;
    }

    saveState() {
      try {
        localStorage.setItem(this.storageKey, JSON.stringify(this.state));
        localStorage.setItem(
          'cehat-parent-telemetry',
          JSON.stringify({
            updatedAt: new Date().toISOString(),
            completedCount: Object.keys(this.state.completedStories).length,
            totalStories: this.bundle.stories.length,
            stats: this.state.stats,
            earnedBadges: this.state.inventory,
            masteredConcepts: this.state.flags,
          }),
        );
      } catch (_) {}
    }

    _describeSourceStory(storyId) {
      const st = this.storyMap.get(storyId);
      return st ? `"${st.title}"` : storyId;
    }

    _itemName(itemId) {
      const ov = this.overlayByItem.get(itemId);
      return ov ? ov.name : itemId.replaceAll('_', ' ');
    }

    _sourceForArtifact(artifact) {
      if (!this.matrix || !Array.isArray(this.matrix.intersections)) return null;
      const edge = this.matrix.intersections.find((x) => x.artifact === artifact);
      return edge ? edge.fromStory : null;
    }

    isChoiceAvailable(choice) {
      if (choice.requiresItem && !this.state.inventory.includes(choice.requiresItem)) {
        const src = this._sourceForArtifact(choice.requiresItem);
        const hint = src
          ? `Butuh ${this._itemName(choice.requiresItem)} dari cerita ${this._describeSourceStory(src)}`
          : `Butuh item: ${this._itemName(choice.requiresItem)}`;
        return { unlocked: false, isSecretRoute: true, reason: hint };
      }
      if (choice.requiresFlag && !this.state.flags.includes(choice.requiresFlag)) {
        const src = this._sourceForArtifact(choice.requiresFlag);
        const hint = src
          ? `Selesaikan dulu petunjuk di ${this._describeSourceStory(src)}`
          : `Butuh petunjuk cerita lain: ${choice.requiresFlag}`;
        return { unlocked: false, isSecretRoute: true, reason: hint };
      }
      if (
        typeof choice.requiresMinItems === 'number' &&
        this.state.inventory.length < choice.requiresMinItems
      ) {
        return {
          unlocked: false,
          isSecretRoute: true,
          reason: `Kumpulkan minimal ${choice.requiresMinItems} item lencana dari cerita lain (${this.state.inventory.length}/${choice.requiresMinItems})`,
        };
      }
      const isSecretRoute = Boolean(
        choice.requiresItem ||
          choice.requiresFlag ||
          typeof choice.requiresMinItems === 'number',
      );
      return { unlocked: true, isSecretRoute, reason: null };
    }

    startStory(storyId) {
      const story = this.storyMap.get(storyId);
      if (!story) throw new Error(`Story not found: ${storyId}`);
      return this.getNodeView(storyId, story.startNodeId);
    }

    getNodeView(storyId, nodeId) {
      const story = this.storyMap.get(storyId);
      if (!story) throw new Error(`Story not found: ${storyId}`);

      const node = story.nodes.find((n) => n.id === nodeId);
      if (node) {
        return {
          type: 'node',
          storyId,
          topic: story.topic,
          storyTitle: story.title,
          node,
          renderedAsset: this.composeAsset(node.asset),
          choices: node.choices.map((c) => ({
            ...c,
            availability: this.isChoiceAvailable(c),
          })),
        };
      }

      const ending = story.endings.find((e) => e.id === nodeId);
      if (ending) {
        const prev = this.state.completedStories[storyId];
        // Never downgrade gold to silver on replay
        const nextTier = prev?.tier === 'gold' && ending.tier !== 'gold' ? 'gold' : ending.tier;
        this.state.completedStories[storyId] = {
          endingId: nextTier === prev?.tier ? prev.endingId : ending.id,
          tier: nextTier,
          completedAt: new Date().toISOString(),
        };
        this.saveState();
        return {
          type: 'ending',
          storyId,
          topic: story.topic,
          storyTitle: story.title,
          ending,
          renderedAsset: this.composeAsset(ending.asset),
          playerState: this.state,
        };
      }

      throw new Error(`Node or Ending not found: ${nodeId} in ${storyId}`);
    }

    selectChoice(storyId, nodeId, choiceId) {
      const story = this.storyMap.get(storyId);
      if (!story) throw new Error(`Story not found: ${storyId}`);
      const node = story.nodes.find((n) => n.id === nodeId);
      if (!node) throw new Error(`Node not found: ${nodeId}`);
      const choice = node.choices.find((c) => c.id === choiceId);
      if (!choice) throw new Error(`Choice not found: ${choiceId}`);

      const check = this.isChoiceAvailable(choice);
      if (!check.unlocked) {
        throw new Error(`Choice locked: ${check.reason}`);
      }

      const eff = choice.effects || {};
      const choiceKey = `${storyId}:${nodeId}:${choiceId}`;
      const alreadyApplied = this.state.appliedChoices.includes(choiceKey);

      if (!alreadyApplied) {
        if (eff.stats) {
          for (const [k, delta] of Object.entries(eff.stats)) {
            this.state.stats[k] = (this.state.stats[k] || 0) + delta;
          }
        }
        this.state.appliedChoices.push(choiceKey);
      }

      if (Array.isArray(eff.addFlags)) {
        for (const flg of eff.addFlags) {
          if (!this.state.flags.includes(flg)) this.state.flags.push(flg);
        }
      }
      if (Array.isArray(eff.addItems)) {
        for (const itm of eff.addItems) {
          if (!this.state.inventory.includes(itm)) this.state.inventory.push(itm);
        }
      }

      this.saveState();
      return this.getNodeView(storyId, choice.nextNodeId);
    }

    composeAsset(assetSpec) {
      const spr =
        this.manifest.baseSprites[assetSpec.baseSpriteIndex] ||
        this.manifest.baseSprites[0];
      const preset = assetSpec.compositeId
        ? this.manifest.compositePresets.find((p) => p.id === assetSpec.compositeId)
        : null;
      const primaryOverlayId =
        assetSpec.overlayBadge || (preset && preset.primaryOverlay) || null;
      const secondaryOverlayId = (preset && preset.secondaryOverlay) || null;
      const mood = assetSpec.mood || (preset && preset.mood) || 'normal';

      return {
        baseSpriteIndex: spr.spriteIndex,
        cssVars: spr.cssVars,
        ariaLabel: spr.label,
        mood,
        primaryOverlay:
          this.manifest.overlayBadges.find((o) => o.id === primaryOverlayId) || null,
        secondaryOverlay:
          this.manifest.overlayBadges.find((o) => o.id === secondaryOverlayId) || null,
        caption: preset ? preset.caption : spr.label,
      };
    }
  }

  root.SiCehatStoryPack = Object.assign(root.SiCehatStoryPack || {}, {
    SiCehatStoryEngine,
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
