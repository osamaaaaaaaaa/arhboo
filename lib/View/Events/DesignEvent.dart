import 'dart:io';

import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

class EditableItem {
  String id;
  String title;
  String text;
  double x;
  double y;
  double fontSize;
  double qrSize;
  Color color;
  String googleFontName;
  bool isQR;
  bool visible;

  EditableItem({
    required this.id,
    required this.title,
    required this.text,
    this.x = 50,
    this.y = 50,
    this.fontSize = 22,
    this.qrSize = 78,
    this.color = Colors.white,
    this.googleFontName = 'Cairo',
    this.isQR = false,
    this.visible = true,
  });

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'text': text,
    'x': x,
    'y': y,
    'font_size': fontSize,
    'qr_size': qrSize,
    'color': color.value,
    'font': googleFontName,
    'is_qr': isQR,
    'visible': visible,
  };
}

class StudioBackground {
  final String title;
  final String url;

  const StudioBackground(this.title, this.url);
}

class ArhaboCompleteStudio extends StatefulWidget {
  const ArhaboCompleteStudio({super.key});

  @override
  State<ArhaboCompleteStudio> createState() => _ArhaboCompleteStudioState();
}

class _ArhaboCompleteStudioState extends State<ArhaboCompleteStudio> {
  static const double _designWidth = 360;
  static const double _designHeight = 560;

  final SupabaseClient supabase = Supabase.instance.client;
  final ImagePicker _picker = ImagePicker();
  final TextEditingController _templateTitleController = TextEditingController(
    text: 'تصميم دعوة جديد',
  );

  File? _selectedImage;
  String? _selectedBackgroundUrl;
  String _selectedItemId = 'event';
  bool _isSaving = false;

  late final List<EditableItem> items;

  final List<String> arabicFonts = const [
    'Cairo',
    'Almarai',
    'Tajawal',
    'Amiri',
    'Reem Kufi',
  ];

  final List<Color> palette = const [
    Colors.white,
    Color(0xFFD4AF37),
    Colors.black,
    Color(0xFF2E7D5B),
    Colors.redAccent,
    Colors.blueAccent,
  ];

  final List<StudioBackground> presetBackgrounds = const [
    StudioBackground(
      'ذهبي فاخر',
      'https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=1400',
    ),
    StudioBackground(
      'قاعة أنيقة',
      'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?q=80&w=1400',
    ),
    StudioBackground(
      'زهور هادئة',
      'https://images.unsplash.com/photo-1523438885200-e635ba2c371e?q=80&w=1400',
    ),
  ];

  bool get hasBackground =>
      _selectedImage != null || (_selectedBackgroundUrl?.isNotEmpty ?? false);

  EditableItem get selectedItem =>
      items.firstWhere((item) => item.id == _selectedItemId);

  @override
  void initState() {
    super.initState();
    items = [
      EditableItem(
        id: 'event',
        title: 'اسم المناسبة',
        text: 'زفاف آل الكرام',
        x: 42,
        y: 78,
        fontSize: 28,
      ),
      EditableItem(
        id: 'date',
        title: 'التاريخ والوقت',
        text: 'الجمعة 15 مايو - 9 مساء',
        x: 42,
        y: 128,
        fontSize: 18,
      ),
      EditableItem(
        id: 'guest',
        title: 'اسم الضيف',
        text: '[اسم الضيف]',
        x: 42,
        y: 202,
        fontSize: 24,
        color: const Color(0xFFD4AF37),
      ),
      EditableItem(
        id: 'extra',
        title: 'تفاصيل إضافية',
        text: 'يشرفنا حضوركم ومشاركتكم فرحتنا',
        x: 42,
        y: 255,
        fontSize: 16,
      ),
      EditableItem(
        id: 'qr',
        title: 'رمز الدخول',
        text: 'QR',
        x: 236,
        y: 405,
        isQR: true,
      ),
    ];
  }

  @override
  void dispose() {
    _templateTitleController.dispose();
    super.dispose();
  }

  Future<void> _pickImage(ImageSource source) async {
    final image = await _picker.pickImage(source: source, imageQuality: 88);
    if (image == null) return;

    setState(() {
      _selectedImage = File(image.path);
      _selectedBackgroundUrl = null;
    });
  }

  void _choosePreset(String url) {
    setState(() {
      _selectedImage = null;
      _selectedBackgroundUrl = url;
    });
  }

  void _resetDesign() {
    setState(() {
      _selectedImage = null;
      _selectedBackgroundUrl = null;
      _selectedItemId = 'event';
    });
  }

  void _showSnack(String message, {bool isError = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: isError ? Colors.redAccent : Colors.green,
      ),
    );
  }

  Future<void> _saveDesign() async {
    if (!hasBackground) {
      _showSnack('اختر صورة أو خلفية أولا', isError: true);
      return;
    }

    final userId = supabase.auth.currentUser?.id;
    if (userId == null) {
      _showSnack('يجب تسجيل الدخول لحفظ التصميم', isError: true);
      return;
    }

    try {
      setState(() => _isSaving = true);

      String? backgroundUrl = _selectedBackgroundUrl;
      if (_selectedImage != null) {
        final path =
            '$userId/${DateTime.now().millisecondsSinceEpoch}_invite.jpg';
        final bytes = await _selectedImage!.readAsBytes();
        await supabase.storage
            .from('event-designs')
            .uploadBinary(
              path,
              bytes,
              fileOptions: const FileOptions(
                contentType: 'image/jpeg',
                upsert: true,
              ),
            );
        backgroundUrl = supabase.storage
            .from('event-designs')
            .getPublicUrl(path);
      }

      final inserted = await supabase
          .from('event_templates')
          .insert({
            'owner_user_id': userId,
            'scope': 'user',
            'title': _templateTitleController.text.trim().isEmpty
                ? 'تصميم دعوة جديد'
                : _templateTitleController.text.trim(),
            'description': 'تم إنشاؤه من استديو التصميم',
            'background_image_url': backgroundUrl,
            'preview_image_url': backgroundUrl,
            'layout_json': {
              'canvas': {'width': _designWidth, 'height': _designHeight},
              'items': items.map((item) => item.toJson()).toList(),
            },
            'styles_json': {
              'theme': 'luxury_dark',
              'primary_color': const Color(0xFFD4AF37).value,
            },
            'is_active': true,
            'is_public': false,
          })
          .select('id')
          .single();

      _showSnack('تم حفظ التصميم كقالب');
      if (mounted) Navigator.pop(context, inserted);
    } catch (e) {
      _showSnack('تعذر حفظ التصميم: $e', isError: true);
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        backgroundColor: const Color(0xFF101010),
        appBar: AppBar(
          backgroundColor: Colors.transparent,
          elevation: 0,
          iconTheme: const IconThemeData(color: Colors.white),
          title: const Text(
            'استديو التصميم',
            style: TextStyle(
              color: Color(0xFFD4AF37),
              fontWeight: FontWeight.bold,
            ),
          ),
          actions: [
            IconButton(
              tooltip: 'صورة من المعرض',
              onPressed: () => _pickImage(ImageSource.gallery),
              icon: const Icon(Icons.photo_library_outlined),
            ),
            IconButton(
              tooltip: 'الكاميرا',
              onPressed: () => _pickImage(ImageSource.camera),
              icon: const Icon(Icons.photo_camera_outlined),
            ),
            IconButton(
              tooltip: 'حفظ',
              onPressed: _isSaving ? null : _saveDesign,
              icon: _isSaving
                  ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.check_circle_outline),
            ),
          ],
        ),
        body: hasBackground ? _buildStudio() : _buildImageChooser(),
      ),
    );
  }

  Widget _buildImageChooser() {
    return ListView(
      padding: const EdgeInsets.all(18),
      children: [
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: const Color(0xFF1E1E1E),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: Colors.white10),
          ),
          child: Column(
            children: [
              const Icon(
                Icons.auto_awesome,
                color: Color(0xFFD4AF37),
                size: 44,
              ),
              const SizedBox(height: 12),
              const Text(
                'ابدأ بتحديد خلفية الدعوة',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 22,
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(height: 8),
              const Text(
                'اختر صورة من جهازك أو استخدم خلفية جاهزة ثم عدل النصوص ومكان QR.',
                textAlign: TextAlign.center,
                style: TextStyle(color: Colors.white54, height: 1.5),
              ),
              const SizedBox(height: 18),
              Row(
                children: [
                  Expanded(
                    child: _chooserButton(
                      'المعرض',
                      Icons.photo_library_outlined,
                      () => _pickImage(ImageSource.gallery),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _chooserButton(
                      'الكاميرا',
                      Icons.photo_camera_outlined,
                      () => _pickImage(ImageSource.camera),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 22),
        const Text(
          'خلفيات جاهزة',
          style: TextStyle(
            color: Colors.white,
            fontSize: 18,
            fontWeight: FontWeight.bold,
          ),
        ),
        const SizedBox(height: 12),
        ...presetBackgrounds.map((background) => _presetTile(background)),
      ],
    );
  }

  Widget _chooserButton(String label, IconData icon, VoidCallback onTap) {
    return ElevatedButton.icon(
      onPressed: onTap,
      icon: Icon(icon),
      label: Text(label),
      style: ElevatedButton.styleFrom(
        backgroundColor: const Color(0xFFD4AF37),
        foregroundColor: Colors.black,
        minimumSize: const Size(double.infinity, 50),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      ),
    );
  }

  Widget _presetTile(StudioBackground background) {
    return InkWell(
      onTap: () => _choosePreset(background.url),
      borderRadius: BorderRadius.circular(16),
      child: Container(
        height: 110,
        margin: const EdgeInsets.only(bottom: 12),
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: Colors.white10),
        ),
        child: Stack(
          fit: StackFit.expand,
          children: [
            Image.network(background.url, fit: BoxFit.cover),
            Container(color: Colors.black.withOpacity(0.35)),
            Padding(
              padding: const EdgeInsets.all(16),
              child: Align(
                alignment: Alignment.bottomRight,
                child: Text(
                  background.title,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStudio() {
    return Column(
      children: [
        Expanded(
          child: Container(
            width: double.infinity,
            padding: const EdgeInsets.fromLTRB(14, 8, 14, 10),
            child: Center(child: _buildCanvas()),
          ),
        ),
        _buildAdvancedPanel(),
      ],
    );
  }

  Widget _buildCanvas() {
    return LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth.clamp(240.0, _designWidth);
        final height = width * (_designHeight / _designWidth);
        final scale = width / _designWidth;

        return Container(
          width: width,
          height: height,
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            color: Colors.black,
            borderRadius: BorderRadius.circular(22),
            boxShadow: const [BoxShadow(color: Colors.black54, blurRadius: 24)],
          ),
          child: Stack(
            fit: StackFit.expand,
            children: [
              _buildBackgroundImage(),
              Container(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      Colors.black.withOpacity(0.34),
                      Colors.transparent,
                      Colors.black.withOpacity(0.42),
                    ],
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                  ),
                ),
              ),
              ...items
                  .where((item) => item.visible)
                  .map(
                    (item) => Positioned(
                      left: item.x * scale,
                      top: item.y * scale,
                      child: GestureDetector(
                        onTap: () => setState(() => _selectedItemId = item.id),
                        onPanUpdate: (details) => setState(() {
                          item.x = (item.x + details.delta.dx / scale).clamp(
                            0,
                            _designWidth - 40,
                          );
                          item.y = (item.y + details.delta.dy / scale).clamp(
                            0,
                            _designHeight - 40,
                          );
                          _selectedItemId = item.id;
                        }),
                        child: Transform.scale(
                          scale: scale,
                          alignment: Alignment.topLeft,
                          child: _buildItemWidget(item),
                        ),
                      ),
                    ),
                  ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildBackgroundImage() {
    if (_selectedImage != null) {
      return Image.file(_selectedImage!, fit: BoxFit.cover);
    }
    return Image.network(_selectedBackgroundUrl!, fit: BoxFit.cover);
  }

  Widget _buildItemWidget(EditableItem item) {
    final isSelected = _selectedItemId == item.id;

    if (item.isQR) {
      return Container(
        padding: const EdgeInsets.all(6),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(
            color: isSelected ? const Color(0xFFD4AF37) : Colors.transparent,
            width: 2,
          ),
        ),
        child: Icon(Icons.qr_code_2, size: item.qrSize, color: item.color),
      );
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 4),
      decoration: BoxDecoration(
        color: isSelected ? Colors.black.withOpacity(0.18) : Colors.transparent,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(
          color: isSelected ? const Color(0xFFD4AF37) : Colors.transparent,
        ),
      ),
      child: Text(
        item.text,
        textAlign: TextAlign.center,
        style: GoogleFonts.getFont(
          item.googleFontName,
          color: item.color,
          fontSize: item.fontSize,
          fontWeight: FontWeight.bold,
          height: 1.18,
          shadows: const [Shadow(color: Colors.black54, blurRadius: 8)],
        ),
      ),
    );
  }

  Widget _buildAdvancedPanel() {
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 18),
      decoration: const BoxDecoration(
        color: Color(0xFF1E1E1E),
        borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
      ),
      child: SafeArea(
        top: false,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 44,
                height: 4,
                decoration: BoxDecoration(
                  color: Colors.white24,
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _templateTitleController,
                      style: const TextStyle(color: Colors.white),
                      decoration: _inputDecoration('اسم التصميم'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  IconButton(
                    tooltip: 'تغيير الخلفية',
                    onPressed: _resetDesign,
                    icon: const Icon(
                      Icons.swap_horizontal_circle_outlined,
                      color: Color(0xFFD4AF37),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              _buildItemsStrip(),
              const SizedBox(height: 12),
              _buildSelectedItemEditor(),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildItemsStrip() {
    return SizedBox(
      height: 42,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: items.length,
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemBuilder: (context, index) {
          final item = items[index];
          final selected = item.id == _selectedItemId;

          return ChoiceChip(
            label: Text(item.title),
            avatar: Icon(
              item.visible
                  ? Icons.visibility_outlined
                  : Icons.visibility_off_outlined,
              size: 16,
              color: selected ? Colors.black : Colors.white70,
            ),
            selected: selected,
            selectedColor: const Color(0xFFD4AF37),
            backgroundColor: Colors.white10,
            labelStyle: TextStyle(
              color: selected ? Colors.black : Colors.white,
              fontWeight: FontWeight.bold,
            ),
            onSelected: (_) => setState(() => _selectedItemId = item.id),
          );
        },
      ),
    );
  }

  Widget _buildSelectedItemEditor() {
    return Column(
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                selectedItem.title,
                style: const TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
            IconButton(
              tooltip: selectedItem.visible ? 'إخفاء' : 'إظهار',
              onPressed: () => setState(() {
                selectedItem.visible = !selectedItem.visible;
              }),
              icon: Icon(
                selectedItem.visible
                    ? Icons.visibility_outlined
                    : Icons.visibility_off_outlined,
                color: Colors.white70,
              ),
            ),
          ],
        ),
        if (!selectedItem.isQR) ...[
          TextField(
            controller: TextEditingController(text: selectedItem.text)
              ..selection = TextSelection.collapsed(
                offset: selectedItem.text.length,
              ),
            style: const TextStyle(color: Colors.white),
            minLines: 1,
            maxLines: 2,
            decoration: _inputDecoration('النص'),
            onChanged: (value) => setState(() => selectedItem.text = value),
          ),
          const SizedBox(height: 10),
          _buildFontList(),
          _sliderRow(
            label: 'حجم الخط',
            value: selectedItem.fontSize,
            min: 10,
            max: 62,
            onChanged: (value) => setState(() => selectedItem.fontSize = value),
          ),
        ] else
          _sliderRow(
            label: 'حجم QR',
            value: selectedItem.qrSize,
            min: 42,
            max: 145,
            onChanged: (value) => setState(() => selectedItem.qrSize = value),
          ),
        _buildColorPicker(),
      ],
    );
  }

  InputDecoration _inputDecoration(String hint) {
    return InputDecoration(
      hintText: hint,
      hintStyle: const TextStyle(color: Colors.white38),
      filled: true,
      fillColor: Colors.white.withOpacity(0.06),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: BorderSide.none,
      ),
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
    );
  }

  Widget _sliderRow({
    required String label,
    required double value,
    required double min,
    required double max,
    required ValueChanged<double> onChanged,
  }) {
    return Row(
      children: [
        SizedBox(
          width: 72,
          child: Text(label, style: const TextStyle(color: Colors.white60)),
        ),
        Expanded(
          child: Slider(
            value: value,
            min: min,
            max: max,
            activeColor: const Color(0xFFD4AF37),
            inactiveColor: Colors.white12,
            onChanged: onChanged,
          ),
        ),
        SizedBox(
          width: 36,
          child: Text(
            value.round().toString(),
            textAlign: TextAlign.end,
            style: const TextStyle(color: Colors.white54),
          ),
        ),
      ],
    );
  }

  Widget _buildFontList() {
    return SizedBox(
      height: 42,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: arabicFonts.length,
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemBuilder: (context, index) {
          final font = arabicFonts[index];
          final selected = selectedItem.googleFontName == font;

          return ChoiceChip(
            label: Text(font, style: GoogleFonts.getFont(font, fontSize: 12)),
            selected: selected,
            selectedColor: const Color(0xFFD4AF37),
            backgroundColor: Colors.white10,
            labelStyle: TextStyle(
              color: selected ? Colors.black : Colors.white,
              fontWeight: FontWeight.bold,
            ),
            onSelected: (_) =>
                setState(() => selectedItem.googleFontName = font),
          );
        },
      ),
    );
  }

  Widget _buildColorPicker() {
    return Padding(
      padding: const EdgeInsets.only(top: 8),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: palette.map((color) {
          final selected = selectedItem.color.value == color.value;
          return GestureDetector(
            onTap: () => setState(() => selectedItem.color = color),
            child: Container(
              margin: const EdgeInsets.symmetric(horizontal: 7),
              width: 31,
              height: 31,
              decoration: BoxDecoration(
                color: color,
                shape: BoxShape.circle,
                border: Border.all(
                  color: selected ? const Color(0xFFD4AF37) : Colors.white24,
                  width: selected ? 3 : 1,
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }
}
