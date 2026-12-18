class SlugParser {
  /// Extracts a normalized tenant slug from:
  /// - raw slug: "abc-rent-a-car"
  /// - shared web URL: "https://renteasy.app/t/abc-rent-a-car/vehicles"
  /// - custom scheme deep link: "renteasy://t/abc-rent-a-car"
  /// - QR JSON payload: '{"tenantSlug":"abc-rent-a-car"}'
  static String? extractSlug(String input) {
    final trimmed = input.trim();
    if (trimmed.isEmpty) return null;

    // Try JSON payload
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      final match =
          RegExp(r'"(?:tenantSlug|slug)"\s*:\s*"([^"]+)"', caseSensitive: false)
              .firstMatch(trimmed);
      if (match != null) {
        return _cleanSlug(match.group(1)!);
      }
    }

    // Try URL / deep link with /t/:slug
    if (trimmed.contains('://') || trimmed.contains('/t/')) {
      final uri = Uri.tryParse(trimmed);
      if (uri != null) {
        final segments =
            uri.pathSegments.where((s) => s.trim().isNotEmpty).toList();
        final tIndex = segments.indexOf('t');
        if (tIndex != -1 && tIndex + 1 < segments.length) {
          return _cleanSlug(segments[tIndex + 1]);
        }
        if (segments.isNotEmpty) {
          return _cleanSlug(segments.last);
        }
      }
    }

    return _cleanSlug(trimmed);
  }

  static String? _cleanSlug(String value) {
    final cleaned = value.trim().toLowerCase().replaceAll(RegExp(r'\s+'), '-');
    if (cleaned.isEmpty) return null;
    if (!RegExp(r'^[a-z0-9-]+$').hasMatch(cleaned)) return null;
    return cleaned;
  }
}
