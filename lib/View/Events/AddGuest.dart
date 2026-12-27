// ignore_for_file: use_key_in_widget_constructors

import 'package:flutter/material.dart';
import 'package:animate_do/animate_do.dart';

class AddGuestsPage extends StatefulWidget {
  @override
  _AddGuestsPageState createState() => _AddGuestsPageState();
}

class _AddGuestsPageState extends State<AddGuestsPage> {
  // قائمة تجريبية للمدعوين (يمكن استبدالها ببيات من جهات الاتصال)
  List<Map<String, dynamic>> allContacts = [
    {
      "name": "أحمد المنصور",
      "phone": "050XXXXXXX",
      "selected": false,
      "guests": 0,
    },
    {
      "name": "سلطان القحطاني",
      "phone": "055XXXXXXX",
      "selected": false,
      "guests": 0,
    },
    {
      "name": "فيصل بن خالد",
      "phone": "054XXXXXXX",
      "selected": false,
      "guests": 0,
    },
    {
      "name": "محمد العتيبي",
      "phone": "056XXXXXXX",
      "selected": false,
      "guests": 0,
    },
  ];

  int get totalInvited => allContacts.where((e) => e['selected']).length;
  int get totalWithSubGuests => allContacts
      .where((e) => e['selected'])
      .fold(0, (prev, element) => prev + (element['guests'] as int) + 1);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Color(0xFF121212),
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        iconTheme: IconThemeData(color: Colors.white),
        title: Text(
          "اختيار المدعوين",
          style: TextStyle(
            fontFamily: 'Tajawal',
            fontWeight: FontWeight.bold,
            color: Colors.white,
          ),
        ),
        centerTitle: true,
      ),
      body: Column(
        children: [
          _buildSearchAndStats(),
          Expanded(
            child: ListView.builder(
              padding: EdgeInsets.symmetric(horizontal: 20),
              itemCount: allContacts.length,
              itemBuilder: (context, index) => _buildContactTile(index),
            ),
          ),
          _buildBottomSummary(),
        ],
      ),
    );
  }

  // الجزء الخاص بالبحث وإحصائيات سريعة
  Widget _buildSearchAndStats() {
    return Padding(
      padding: EdgeInsets.all(20),
      child: Column(
        children: [
          TextField(
            style: TextStyle(color: Colors.white),
            decoration: InputDecoration(
              hintText: "بحث في جهات الاتصال...",
              hintStyle: TextStyle(color: Colors.grey),
              prefixIcon: Icon(Icons.search, color: Color(0xFFD4AF37)),
              filled: true,
              fillColor: Colors.white10,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(15),
                borderSide: BorderSide.none,
              ),
            ),
          ),
          SizedBox(height: 15),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              _miniStat("إجمالي المدعوين", "$totalInvited"),
              _miniStat("بما فيهم المرافقين", "$totalWithSubGuests"),
            ],
          ),
        ],
      ),
    );
  }

  Widget _miniStat(String label, String value) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 15, vertical: 8),
      decoration: BoxDecoration(
        color: Color(0xFFD4AF37).withOpacity(0.1),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        children: [
          Text(label, style: TextStyle(color: Colors.grey[400], fontSize: 12)),
          SizedBox(width: 8),
          Text(
            value,
            style: TextStyle(
              color: Color(0xFFD4AF37),
              fontWeight: FontWeight.bold,
            ),
          ),
        ],
      ),
    );
  }

  // تصميم كرت الشخص المدعو
  Widget _buildContactTile(int index) {
    var contact = allContacts[index];
    bool isSelected = contact['selected'];

    return FadeInRight(
      delay: Duration(milliseconds: index * 100),
      child: Container(
        margin: EdgeInsets.only(bottom: 12),
        padding: EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: isSelected
              ? Color(0xFFD4AF37).withOpacity(0.05)
              : Colors.white.withOpacity(0.05),
          borderRadius: BorderRadius.circular(15),
          border: Border.all(
            color: isSelected ? Color(0xFFD4AF37) : Colors.transparent,
          ),
        ),
        child: Column(
          children: [
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: CircleAvatar(
                backgroundColor: isSelected
                    ? Color(0xFFD4AF37)
                    : Colors.grey[800],
                child: Icon(
                  isSelected ? Icons.check : Icons.person,
                  color: Colors.black,
                ),
              ),
              title: Text(
                contact['name'],
                style: TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.bold,
                ),
              ),
              subtitle: Text(
                contact['phone'],
                style: TextStyle(color: Colors.grey),
              ),
              trailing: Checkbox(
                value: isSelected,
                activeColor: Color(0xFFD4AF37),
                checkColor: Colors.black,
                onChanged: (val) =>
                    setState(() => allContacts[index]['selected'] = val),
              ),
            ),
            if (isSelected)
              FadeInDown(
                duration: Duration(milliseconds: 300),
                child: Padding(
                  padding: const EdgeInsets.only(top: 10),
                  child: Row(
                    children: [
                      Text(
                        "عدد المرافقين:",
                        style: TextStyle(color: Colors.grey[400], fontSize: 13),
                      ),
                      Spacer(),
                      _counterButton(Icons.remove, () {
                        if (contact['guests'] > 0)
                          setState(() => allContacts[index]['guests']--);
                      }),
                      Padding(
                        padding: EdgeInsets.symmetric(horizontal: 15),
                        child: Text(
                          "${contact['guests']}",
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                      _counterButton(Icons.add, () {
                        setState(() => allContacts[index]['guests']++);
                      }),
                    ],
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _counterButton(IconData icon, VoidCallback onTap) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: EdgeInsets.all(5),
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          border: Border.all(color: Color(0xFFD4AF37)),
        ),
        child: Icon(icon, color: Color(0xFFD4AF37), size: 18),
      ),
    );
  }

  // الزر السفلي للحفظ
  Widget _buildBottomSummary() {
    return Container(
      padding: EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Color(0xFF1E1E1E),
        borderRadius: BorderRadius.vertical(top: Radius.circular(30)),
      ),
      child: SafeArea(
        child: Row(
          children: [
            Expanded(
              child: ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: Color(0xFFD4AF37),
                  padding: EdgeInsets.symmetric(vertical: 15),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(15),
                  ),
                ),
                onPressed: () {
                  // هنا يتم الحفظ في قاعدة البيانات
                },
                child: Text(
                  "تأكيد وإرسال ($totalInvited)",
                  style: TextStyle(
                    color: Colors.black,
                    fontWeight: FontWeight.bold,
                    fontSize: 16,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
