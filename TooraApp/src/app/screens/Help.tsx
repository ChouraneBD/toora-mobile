import React, { useContext } from "react";
import { 
  StyleSheet, 
  View, 
  Text, 
  FlatList, 
  TouchableOpacity,
  ScrollView,
  Linking,
  Platform
} from "react-native";
import { 
  FontAwesome5, 
  MaterialIcons, 
  Ionicons, 
  Feather 
} from "@expo/vector-icons";

import Header from "../components/Header";
import { Colors, Strings } from "../constants";
import GlobalContext from "../contexts/GlobalContext";
import { helpArray } from "../utilities/utilities";

const Help = () => {
  const { language } = useContext(GlobalContext);

  const handleContactPress = (type: 'phone' | 'email' | 'whatsapp') => {
    switch(type) {
      case 'phone':
        Linking.openURL('tel:+212522123456');
        break;
      case 'email':
        Linking.openURL('mailto:support@TOOORA.ma');
        break;
      case 'whatsapp':
        Linking.openURL('https://wa.me/212698080070');
        break;
    }
  };

  const renderHelpItem = ({ item }: any) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.iconContainer}>
          {item.id === 1 && <MaterialIcons name="description" size={22} color={Colors.primary} />}
          {item.id === 2 && <FontAwesome5 name="question-circle" size={22} color={Colors.primary} />}
          {item.id === 3 && <FontAwesome5 name="tag" size={22} color={Colors.primary} />}
          {item.id === 4 && <Ionicons name="headset" size={24} color={Colors.primary} />}
        </View>
        <Text style={styles.title}>{item.title}</Text>
      </View>
      <Text style={styles.paragraph}>{item.paragraph}</Text>
      
      {item.id === 2 && (
        <View style={styles.stepsContainer}>
          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>1</Text>
            </View>
            <Text style={styles.stepText}>Trouvez une station sur la carte</Text>
          </View>
          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>2</Text>
            </View>
            <Text style={styles.stepText}>Sélectionnez un vélo disponible</Text>
          </View>
          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>3</Text>
            </View>
            <Text style={styles.stepText}>Réservez via l'application</Text>
          </View>
          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>4</Text>
            </View>
            <Text style={styles.stepText}>Débloquez avec QR code</Text>
          </View>
          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>5</Text>
            </View>
            <Text style={styles.stepText}>Roulez et profitez !</Text>
          </View>
        </View>
      )}
      
      {item.id === 3 && (
        <View style={styles.pricingContainer}>
          <View style={styles.priceItem}>
            <FontAwesome5 name="clock" size={16} color={Colors.primary} />
            <Text style={styles.priceLabel}>Standard</Text>
            <Text style={styles.priceValue}>6€/heure</Text>
          </View>
          <View style={styles.priceItem}>
            <FontAwesome5 name="calendar-alt" size={16} color={Colors.primary} />
            <Text style={styles.priceLabel}>Mensuel</Text>
            <Text style={styles.priceValue}>30€/mois</Text>
          </View>
          <View style={styles.priceItem}>
            <FontAwesome5 name="graduation-cap" size={16} color={Colors.primary} />
            <Text style={styles.priceLabel}>Étudiant</Text>
            <Text style={[styles.priceValue, styles.discountText]}>-20%</Text>
          </View>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <Header title={Strings[language]?.headers?.help || "Aide & Support"} />
      
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Introduction */}
        <View style={styles.introCard}>
          <View style={styles.introHeader}>
            <FontAwesome5 name="hands-helping" size={28} color={Colors.primary} />
            <Text style={styles.introTitle}>Comment pouvons-nous vous aider ?</Text>
          </View>
          <Text style={styles.introText}>
            Trouvez rapidement les réponses à vos questions ou contactez notre équipe de support.
          </Text>
        </View>

        {/* FAQ Sections */}
        <FlatList
          data={helpArray}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderHelpItem}
          scrollEnabled={false}
          contentContainerStyle={styles.listContent}
        />

        {/* Contact Section */}
        <View style={styles.contactCard}>
          <Text style={styles.contactTitle}>📞 Contactez-nous</Text>
          <Text style={styles.contactSubtitle}>
            Notre équipe est disponible pour vous aider
          </Text>
          
          <View style={styles.contactOptions}>
            <TouchableOpacity 
              style={styles.contactButton}
              onPress={() => handleContactPress('phone')}
            >
              <View style={[styles.contactIcon, { backgroundColor: '#4CAF50' }]}>
                <Feather name="phone" size={22} color="white" />
              </View>
              <View style={styles.contactInfo}>
                <Text style={styles.contactMethod}>Téléphone</Text>
                <Text style={styles.contactDetail}>+212 698 080 070</Text>
              </View>
              <MaterialIcons name="chevron-right" size={24} color={Colors.darkGray} />
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.contactButton}
              onPress={() => handleContactPress('email')}
            >
              <View style={[styles.contactIcon, { backgroundColor: '#2196F3' }]}>
                <Feather name="mail" size={22} color="white" />
              </View>
              <View style={styles.contactInfo}>
                <Text style={styles.contactMethod}>Email</Text>
                <Text style={styles.contactDetail}>support@TOOORA.ma</Text>
              </View>
              <MaterialIcons name="chevron-right" size={24} color={Colors.darkGray} />
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.contactButton}
              onPress={() => handleContactPress('whatsapp')}
            >
              <View style={[styles.contactIcon, { backgroundColor: '#25D366' }]}>
                <FontAwesome5 name="whatsapp" size={22} color="white" />
              </View>
              <View style={styles.contactInfo}>
                <Text style={styles.contactMethod}>WhatsApp</Text>
                <Text style={styles.contactDetail}>+212 698 080 070</Text>
              </View>
              <MaterialIcons name="chevron-right" size={24} color={Colors.darkGray} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.hoursContainer}>
            <View style={styles.hoursHeader}>
              <MaterialIcons name="access-time" size={20} color={Colors.primary} />
              <Text style={styles.hoursTitle}>Horaires d'ouverture</Text>
            </View>
            <View style={styles.hoursGrid}>
              <View style={styles.hourItem}>
                <Text style={styles.hourDay}>Lun - Ven</Text>
                <Text style={styles.hourTime}>8h - 22h</Text>
              </View>
              <View style={styles.hourItem}>
                <Text style={styles.hourDay}>Samedi</Text>
                <Text style={styles.hourTime}>9h - 20h</Text>
              </View>
              <View style={styles.hourItem}>
                <Text style={styles.hourDay}>Dimanche</Text>
                <Text style={styles.hourTime}>9h - 18h</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Emergency Info */}
        <View style={styles.emergencyCard}>
          <View style={styles.emergencyHeader}>
            <MaterialIcons name="warning" size={24} color="#FF9800" />
            <Text style={styles.emergencyTitle}>Urgence Vélo</Text>
          </View>
          <Text style={styles.emergencyText}>
            En cas de problème technique avec votre vélo (panne, crevaison, etc.), 
            contactez immédiatement le support. Un technicien sera envoyé sur place.
          </Text>
          <TouchableOpacity style={styles.emergencyButton}>
            <Text style={styles.emergencyButtonText}>Signaler un problème</Text>
            <MaterialIcons name="build" size={18} color="white" />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.lightGray,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  listContent: {
    paddingBottom: 10,
  },
  
  // Intro Card
  introCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 20,
    marginTop: 10,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  introHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  introTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.darkGray,
    marginLeft: 12,
    flex: 1,
  },
  introText: {
    fontSize: 15,
    color: Colors.darkGray,
    lineHeight: 22,
  },
  
  // Help Cards
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.gray,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.darkGray,
    flex: 1,
  },
  paragraph: {
    fontSize: 15,
    color: Colors.darkGray,
    lineHeight: 22,
    marginBottom: 15,
  },
  
  // Steps Container
  stepsContainer: {
    marginTop: 10,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stepNumberText: {
    color: Colors.white,
    fontWeight: '700',
    fontSize: 12,
  },
  stepText: {
    fontSize: 14,
    color: Colors.darkGray,
    flex: 1,
  },
  
  // Pricing Container
  pricingContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: Colors.lightGray,
  },
  priceItem: {
    alignItems: 'center',
    flex: 1,
  },
  priceLabel: {
    fontSize: 12,
    color: Colors.darkGray,
    marginTop: 6,
    marginBottom: 2,
  },
  priceValue: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primary,
  },
  discountText: {
    color: '#4CAF50',
  },
  
  // Contact Section
  contactCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 20,
    marginTop: 10,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  contactTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.darkGray,
    marginBottom: 8,
  },
  contactSubtitle: {
    fontSize: 14,
    color: Colors.gray,
    marginBottom: 20,
  },
  contactOptions: {
    marginBottom: 25,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.lightGray,
  },
  contactIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  contactInfo: {
    flex: 1,
  },
  contactMethod: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.darkGray,
    marginBottom: 2,
  },
  contactDetail: {
    fontSize: 14,
    color: Colors.gray,
  },
  hoursContainer: {
    backgroundColor: Colors.lightGray,
    borderRadius: 12,
    padding: 16,
  },
  hoursHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  hoursTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.darkGray,
    marginLeft: 10,
  },
  hoursGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  hourItem: {
    alignItems: 'center',
    flex: 1,
  },
  hourDay: {
    fontSize: 12,
    color: Colors.gray,
    marginBottom: 4,
  },
  hourTime: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.darkGray,
  },
  
  // Emergency Card
  emergencyCard: {
    backgroundColor: '#FFF8E1',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#FFECB3',
  },
  emergencyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  emergencyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#E65100',
    marginLeft: 12,
  },
  emergencyText: {
    fontSize: 14,
    color: '#5D4037',
    lineHeight: 20,
    marginBottom: 20,
  },
  emergencyButton: {
    backgroundColor: '#FF9800',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 12,
  },
  emergencyButtonText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '600',
    marginRight: 8,
  },
});

export default Help;